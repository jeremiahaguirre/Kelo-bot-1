// Kelo-bot-1 — js/farmhouselife.js
// Loaded after farmhouse.js. What he does in the farmhouse on farm days: rubber boots and work gloves off and on and his hands washed in the mudroom, a shower after dirty work, the farm's papers at the desk, a short rest with a book, a meal cooked at the range from what the
// farm gives and eaten at the table, the wood stove lit when it is cold, a night in the bed there after a late day. His home and his bed stay in town: one meal a day at most and
// a night there only every third. Metres in the house's own frame; every place he stands is looked for by js/farmhouse.js farmHouseWay.
const FARM_LIFE = {
  tray: { x: 1.3, z: 2.75, by: [0.72, 2.98, 1, -0.3] },                    // the boots' tray, and where he kneels to them: x, z, facing
  basin: { by: [0.75, 3.8, 1, 0], at: [1.36, 0.86, 3.8], tap: [1.42, 0.92, 3.8] }, towel: { by: [0.95, 3.08, 1, 0.35], at: [1.53, 1.12, 3.3] },
  counter: { by: [-5.22, 3.3, -1, 0], at: [-5.98, 0.9, 3.3] }, range: { by: [-5.12, 0.02, -1, 0], pan: [-5.78, 0.905, -0.1], set: [-5.76, 0.905, 0.32] },
  table: { by: [-2.92, 3.68, -1, -0.3], seat: [-3.19, 0.458, 2.87], plate: [-3.48, 0.748, 2.87], lay: [-2.92, 3.68, -1, -0.95], put: [-3.46, 0.748, 3.2] },
  logs: { by: [5.45, 0.5, 0, -1], at: [5.5, 0.3, -0.1] }, stove: { by: [4.25, 1.0, 0, -1], at: [4.25, 0.45, 0.5] },
  bed: { by: [4.88, -3.68, -1, 0], at: [4.06, 0.72, -3.38], edge: 0.37 },   // (edge: from his middle to the mattress's, tools/blender/farm/farmhouse_in.py: its middle at 3.75, 0.68 to each side)
  gloves: { at: [1.36, 4.46], face: [-1, 0], hw: 0.18, hd: 0.165 },        // the stand by the front door his work gloves lie on
  shower: { by: [-4.8, -3.74, -1, 0], shut: [-5.86, -3.74, 1, 0], in: [-5.86, -4.0, -1, 0], tap: [-6.3, 1.14, -4.1], head: [-5.98, 2.02, -4.1], dry: { by: [-5.68, -2.0, -1, 0], at: [-6.24, 1.1, -2.0] }, door: { x: -5.412, open: -4.465, shut: -3.635, grip: 0.36, y: 1.1 } },
  desk: { by: [0.02, -3.66, 0, -1], seat: [-0.7, 0.458, -3.7], paper: [-0.53, 0.772, -4.3], rest: [-0.86, 0.785, -4.2], put: [0.02, -3.66] },
  chair: { by: [5.0, 2.45, -1, 0], seat: [5.6, 0.475, 2.45], book: [5.2, 0.86, 2.45] }, shelf: { by: [2.42, 3.3, -1, 0], at: [1.95, 1.05, 3.3] },
  fireH: 5, coldC: 8, hungry: 72, nights: 3, papers: 7
};
const farmLife = { pose: null, boots: null, bootsOf: null, fit: new WeakMap(), props: new Map(), pan: null, food: null, tap: null, water: false, fire: 0, cooking: false, fireMat: null, door: null, doorK: 0, doorTo: 0, spray: false, drops: null };
function farmHouseLog() { const X = farm2State(); return X.house || (X.house = { mealDay: -9, nightDay: -9, fireTill: 0, boots: false, meals: 0, table: null }); }
function farmLifeV(p, out = new THREE.Vector3()) { const q = farmInAt('farmhouse', p[0], p[2]); return out.set(q.x, farmLifeY() + p[1] * FARM_U, q.z); }
function farmLifeY() { return farmBuildingMeshes.farmhouse.position.y + FARM_PORCH.top; }
function farmLifeYaw(dx, dz) { const f = farmInFlip('farmhouse'); return Math.atan2(f * dx, f * dz); }
async function farmLifeStand(b) {   // (true only when he stands there: held up on the way he would shower before the glass)
      const q = farmInAt('farmhouse', b[0], b[1]); if (!(await farm2StandAt({ ...q, face: farmLifeYaw(b[2], b[3]) }))) return false;
      const ok = await farmUntil(() => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) < 0.3, 1500); if (!ok) console.warn('farmhouse: he does not get to', b[0], b[1]); return ok;
    }
function farmLifeHere() { return Boolean(farmSite()) && farmHouseOpen() && farmInSite(state.botPos.x, state.botPos.z, 2) && farmFastK() === 1; }
// A thing of the rooms' file (tool__...), at real size
function farmLifePiece(name) {
      const sc = farmGlbScene('farmhouseIn'), n = sc && sc.children.find(o => o.name === 'tool__' + name); if (!n) return null;
      const g = new THREE.Group(); g.name = 'farmHouse:' + name; g.userData.solidPass = 'in his hands or on the table'; g.userData.ownSize = true;
      n.traverse(o => { if (o.isMesh) { const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); g.add(c); } });
      g.scale.setScalar(FARM_U); return g;
    }
function farmLifePut(name, p, yaw = 0) { const g = farmLifePiece(name); if (!g) return null; farmLifeV(p, g.position); g.rotation.y = farmLifeYaw(Math.sin(yaw), Math.cos(yaw)); scene.add(g); farmLife.props.set(name, g); return g; }
function farmLifeGone(name) { const g = farmLife.props.get(name); if (g) { if (g.parent) g.parent.remove(g); farmLife.props.delete(name); } }
async function farmLifeInside() { return farmUntil(() => Boolean(farmHouse.group), 12000); }
// (from where it is: without that he went down to the floor for the book on the shelf, the bowl on the counter and the plate)
async function farmLifeTake(name, at, o = farmLifePiece(name)) { if (!o) return false; setCarriedObject(o, 0, { from: farmLifeV(at) }); await keloHandoffSettled(); return true; }
async function farmLifeDown(at = null, then = null) {   // (at: set down there, and the house's own takes its place the same moment)
      if (at) setCarriedObject(null, 0, { to: farmLifeV(at), placed: o => { if (o.parent) o.parent.remove(o); if (then) then(); } }); else setCarriedObject(null, 0, { stow: true }); await keloHandoffSettled();
    }
// What he carries, as a thing of its own right where it is in his hands: he sits down with it
function farmLifeFromHands(name) {
      const o = carriedObject, g = farmLifePiece(name); if (!g) return null;
      if (o && o.parent) { o.updateWorldMatrix(true, false); o.getWorldPosition(g.position); o.getWorldQuaternion(g.quaternion); o.visible = false; }
      setCarriedObject(null, 0, { stow: true }); scene.add(g); farmLife.props.set(name, g); return g;
    }
function farmLifeSmooth(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }

// --- Sitting and lying: from where he stands onto it and back, never in one frame
function farmHousePose() {
      const P = farmLife.pose; if (!P) return null;
      const k = farmLifeSmooth(P.clock() / P.ms), a = P.from, b = P.to; P.out.x = a.x + (b.x - a.x) * k; P.out.y = a.y + (b.y - a.y) * k; P.out.z = a.z + (b.z - a.z) * k; P.out.rx = P.rx; P.out.ry = P.ry; P.out.act = P.act; return P.out;
    }
function farmLifePose(to, act, ry, rx = 0, ms = 900) { const g = keloGroup.position, was = farmLife.pose; farmLife.pose = { stand: was ? was.stand : { x: state.botPos.x, z: state.botPos.z }, from: { x: g.x, y: g.y, z: g.z }, to, act, ry, rx, ms, clock: keloClock(), out: {} }; }
async function farmLifeUp(ms = 1100) {
      const P = farmLife.pose; if (!P) return;
      if (P.rx) { farmLife.pose = null; await farmUntil(() => false, 5900); return; }   // (out of the bed the clip itself brings him to his feet beside it)
      const at = P.stand; farmLifePose({ x: at.x, y: keloFloorAt(at.x, at.z), z: at.z }, null, P.ry, 0, ms); await farmUntil(() => false, ms + 300); farmLife.pose = null;
    }

// --- His rubber boots: in the tray by the inner door, or on his feet, as big as those are with the skin he wears
function farmLifeFoot(bone) {
      let F = farmLife.fit.get(bone); if (F) return F;
      const box = new THREE.Box3(), inv = new THREE.Matrix4(), m = new THREE.Matrix4(), b = new THREE.Box3(); bone.updateWorldMatrix(true, true); inv.copy(bone.matrixWorld).invert();
      bone.traverse(o => { if (!o.isMesh || o.userData.farmBoot || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(b.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
      F = box.isEmpty() ? null : box; if (F) farmLife.fit.set(bone, F); return F;
    }
// (his own foot is not drawn inside the boot: its toes stood out through the rubber)
function farmLifeFootIn(bone, inside) { if (Boolean(bone.userData.booted) === inside) return; bone.userData.booted = inside; bone.traverse(o => { if (!o.isMesh || o.userData.farmBoot) return; if (inside && o.visible) { o.visible = false; o.userData.inBoot = true; } else if (!inside && o.userData.inBoot) { o.visible = true; delete o.userData.inBoot; } }); }
function farmLifeBoots(H, shell) {
      const L = farmLife, on = farmHouseLog().boots;
      if (!L.boots) { const a = farmLifePiece('boot'), b = a && farmLifePiece('boot'); if (!a) return; L.boots = [a, b]; L.boots.forEach(g => g.traverse(o => { o.userData.farmBoot = true; })); }
      const feet = [keloLeftFoot, keloRightFoot]; if (L.shift && farmLifeBootsShift(H, feet)) return;
      L.boots.forEach((g, i) => {
        const home = !on, to = home ? H.group : feet[i]; if (!to) return;
        if (g.parent !== to) { to.add(g); g.rotation.set(0, 0, 0); if (home) { farmLifeTray(i, g.position); g.scale.setScalar(FARM_U); }
          else { const F = farmLifeFoot(to); if (F) { const w = F.max.x - F.min.x, l = F.max.z - F.min.z; g.scale.set(w * 1.1 / 0.088, FARM_U, l * 1.08 / 0.25); g.position.set((F.min.x + F.max.x) / 2, F.min.y - 0.004, (F.min.z + F.max.z) / 2 - 0.05 * g.scale.z); } } }
        if (on) g.visible = farmInSite(state.botPos.x, state.botPos.z, 30) && !(typeof gearWorn === 'function' && gearWorn()); else g.visible = true;   // (off the farm they lie in the car)
        if (feet[i]) farmLifeFootIn(feet[i], on && g.visible);
      });
    }
// Between his feet and the tray, each by itself, as his clip has him (js/kelo-clips.js bootsOff, bootsOn): down his shin off the foot, then over to its place
const farmLifeBM = { f: new THREE.Matrix4(), t: new THREE.Matrix4(), l: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), p2: new THREE.Vector3(), q2: new THREE.Quaternion(), s2: new THREE.Vector3() };
function farmLifeBootsAt() {   // (seconds into taking them off, whichever way he does it; how far both hands are on which)
      const L = farmLife.shift, c = keloClip.cur, T = KELO_BOOT_T, name = L.on ? 'bootsOn' : 'bootsOff'; if (c && c.clip && c.clip.name === name) { L.t = c.t; L.began = true; } else if (L.began) L.t = T.end; return L.on ? T.end - L.t : L.t;
    }
function farmLifeBootsShift(H, feet) {
      const L = farmLife, B = farmLifeBM, T = KELO_BOOT_T, U = FARM_U, t = farmLifeBootsAt(); H.group.updateWorldMatrix(true, false);
      L.boots.forEach((g, i) => {
        const F = farmLifeFoot(feet[i]), w = F.max.x - F.min.x, l = F.max.z - F.min.z, t0 = t - i * T.next, off = farmLifeSmooth((t0 - T.out) / (T.off - T.out)), lay = farmLifeSmooth((t0 - T.off) / (T.laid - T.off)), sz = l * 1.08 / 0.25; if (g.parent !== scene) scene.add(g); g.visible = true; farmLifeFootIn(feet[i], off < 0.01);
        B.l.compose(B.p.set((F.min.x + F.max.x) / 2, F.min.y - 0.004 - off * 0.40, (F.min.z + F.max.z) / 2 - 0.05 * sz), B.q.identity(), B.s.set(w * 1.1 / 0.088, U, sz)); feet[i].updateWorldMatrix(true, false); B.f.multiplyMatrices(feet[i].matrixWorld, B.l).decompose(g.position, g.quaternion, g.scale); if (!lay) return;
        B.t.multiplyMatrices(H.group.matrixWorld, B.l.compose(farmLifeTray(i, B.p), B.q.identity(), B.s.setScalar(U))).decompose(B.p2, B.q2, B.s2); g.position.lerp(B.p2, lay); g.position.y += 0.05 * Math.sin(Math.PI * lay); g.quaternion.slerp(B.q2, lay); g.scale.lerp(B.s2, lay);
      });
      return true;
    }
const farmLifeTray = (i, out) => out.set((FARM_LIFE.tray.x - 0.08 + i * 0.16) * FARM_U, 0.25 + (FARM_HOUSE.up + 0.02) * FARM_U, (FARM_LIFE.tray.z - 0.03) * FARM_U);
// His hands on the rim of the one he is at, a side each, however it is turned
function farmLifeBootsHold() {
      const L = farmLife, T = KELO_BOOT_T, B = L.shift && L.boots, l = new THREE.Vector3(), r = new THREE.Vector3(), out = { l, r, gl: 0.55, gr: 0.55 };
      return () => { if (!B) return null; const t = farmLifeBootsAt(), i = t > T.next + T.laid - T.off ? 1 : 0, g = B[i], y = keloGroup.rotation.y; if (t < 0.3 || t > T.next + T.laid + 0.15) return null; for (const [o, s] of [[l, -1], [r, 1]]) { g.updateWorldMatrix(true, false); g.localToWorld(o.set(0, 0.225, 0)); const w = 0.056 * FARM_U * s; o.x += Math.cos(y) * w; o.z -= Math.sin(y) * w; } return out; };
    }
async function farmLifeBootsTo(on) {
      if (farmHouseLog().boots === on || !(await farmLifeStand(FARM_LIFE.tray.by))) return false;
      farmSay(on ? 'Pulling his rubber boots on' : 'Taking his muddy boots off', '🥾', on ? 'Back into the boots, there is mud out there.' : 'Boots off at the door. The floor stays clean.');
      const hold = (farmLife.shift = { on, t: 0, began: false }, farmLifeBootsHold()); setKeloReach(hold, 20000, { held: true }); keloDoing(on ? 'bootsOn' : 'bootsOff');
      try { if (!(await keloStay(KELO_BOOT_T.end * 1000 + 100))) return false; farmHouseLog().boots = on; return true; } finally { farmLife.shift = null; keloDoing(null); clearKeloReach(hold); }
    }
// In by the front door: his work gloves on their stand, his boots in their tray
async function farmHouseEnter() {
      if (typeof carriedObject !== 'undefined' && carriedObject) await farmLifeDown();   // (his hands free)
      if (!(await farmGo(farmInAt('farmhouse', 0, 6.3), 240000, 0.5)) || !(await farmLifeInside())) return false;
      await farmLifeGloves(false); await farmLifeBootsTo(false); return true;
    }
// Boots off, hands washed under the tap and dried
async function farmHouseWash() {
      const S = FARM_LIFE; if (!(await farmHouseEnter())) return false;
      if (!(await farmLifeStand(S.basin.by))) return false;
      farmSay('Washing his hands in the mudroom', '🧼', 'Soap first, then all the way up to the elbows.');
      const l = new THREE.Vector3(), r = new THREE.Vector3(), c = keloClock();
      const rub = () => { const t = c() / 1000, k = 0.035 * Math.sin(t * 7), o = S.basin.at; farmLifeV([o[0] - 0.06, o[1] + 0.05 + k * 0.4, o[2] - 0.045 + k], l); farmLifeV([o[0] - 0.02, o[1] + 0.06 - k * 0.4, o[2] + 0.045 - k], r); return { l, r }; };
      farmLife.water = true; setKeloReach(rub, 60000);
      try { if (!(await keloStay(7000))) return false; } finally { farmLife.water = false; clearKeloReach(rub); }
      if (!(await farmLifeStand(S.towel.by))) return false;
      const c2 = keloClock(), dry = () => { const k = 0.05 * Math.sin(c2() / 1000 * 5), o = S.towel.at; farmLifeV([o[0], o[1] + k, o[2] - 0.06], l); farmLifeV([o[0], o[1] - k, o[2] + 0.06], r); return { l, r }; };
      setKeloReach(dry, 60000); try { return await keloStay(3000); } finally { clearKeloReach(dry); }
    }
async function farmHouseOut() { const ok = await farmLifeBootsTo(true); if (farmLifeGloveWork()) await farmLifeGloves(true); return (await farmGo(farmInAt('farmhouse', 0, 8.6), 60000, 0.5)) && ok; }

// --- His leather gloves on the farm: a pair on the stand by the front door (js/leathergloves.js GLOVE_PLACES.farmhouse). Off as he comes in, whatever stand they came from; on again as he
// goes out, if he came with them or the next work wants them. They never go to town: past the farm's edge they lie in the car, as his boots do
const FARM_GLOVE_WORK = /^(bedstalls|scrape|haydown|supplies|deadhens|coop:muck|coop:feed)$/;
GLOVE_PLACES.farmhouse = { key: 'farmhouse', gloves: 'leather', supply: 'leatherGloves', name: 'farmhouse door', there: () => Boolean(farmSite()) && farmHouseOpen() && Boolean(farmHouse.group),
  spot: () => { const G = FARM_LIFE.gloves, q = farmInAt('farmhouse', G.at[0], G.at[1]); return { ...q, y: farmLifeY(), ry: farmLifeYaw(G.face[0], G.face[1]) }; } };
// (built once by js/leathergloves.js; the farm's place may be another by then: the stand goes with the house)
function farmLifeGlovePlace() {
      const p = GLOVE_PLACES.farmhouse; if (!p.there()) return null; if (!p.model) glovePlacesBuild(); if (!p.model) return null;
      const G = FARM_LIFE.gloves, q = farmInAt('farmhouse', G.at[0], G.at[1]);
      if (Math.abs(q.x - p.at.x) + Math.abs(q.z - p.at.z) > 0.01) { p.at = p.spot(); p.stand = { x: p.at.x + Math.sin(p.at.ry) * WORK_GLOVE_STAND, z: p.at.z + Math.cos(p.at.ry) * WORK_GLOVE_STAND }; p.model.position.set(p.at.x, p.at.y, p.at.z); p.model.rotation.y = p.at.ry; p.model.updateMatrixWorld(true); }
      return p;
    }
function farmLifeGloveCtx(p) { return glovePlaceCtx(p, (x, z) => farm2StandAt({ x, z, face: p.at.ry + Math.PI })); }
function farmLifeGloveWork() { const next = farmLife.gloved || (typeof farm2Chores === 'function' && farm2State().startedAt > 0 && farm2Chores().find(c => !/^house:/.test(c.key))); farmLife.gloved = false; return next === true || Boolean(next && FARM_GLOVE_WORK.test(next.key)); }
async function farmLifeGloves(on) {
      const p = farmLifeGlovePlace(), set = workGloveWorn(); if (!p || (on ? set : !set || set.kind !== 'leather')) return false;
      if (!p.model.userData.gloveNode || gloveHandsFull()) return false;
      if (on && !supplyOwned(p.supply)) return false;
      if (!on) {   // (the pair he comes with stays here: its place is this stand from now on)
        farmLife.gloved = true; const o = p.model.userData.gloveNode('gloves'); o.updateWorldMatrix(true, false); const at = o.getWorldPosition(new THREE.Vector3());
        set.key = p.key; set.st = p.model; for (const k of ['left', 'right']) set[k].rest = { o: at, yaw: p.at.ry }; workGlovesShown();
      }
      try { return await (on ? workGloveOn(farmLifeGloveCtx(p), 'leather') : workGloveOff(farmLifeGloveCtx(p))); } catch (e) { console.warn('gloves', e); return false; }
    }
// Something else next, or his day here is over: back on their stand; off the farm they are in the car
async function farmLifeGlovesHome() {
      const set = workGloveWorn(); if (!set || set.key !== 'farmhouse') return;
      if (!farmInSite(state.botPos.x, state.botPos.z, 30)) { workGloveSettle(set); return; }
      if (state.riding || !(await farmGo(farmInAt('farmhouse', 0, 6.3), 240000, 0.5)) || !(await farmLifeInside())) return;
      await farmLifeGloves(false); farmLife.gloved = false; await farmGo(farmInAt('farmhouse', 0, 8.6), 60000, 0.5);
    }

// --- The shower: after dirty work. Its glass door is slid shut behind him, by hand, and open again
function farmLifeDoorAt(k) { const D = FARM_LIFE.shower.door; return D.open + (D.shut - D.open) * k; }
async function farmLifeDoor(to) {
      const D = FARM_LIFE.shower.door, L = farmLife, v = new THREE.Vector3(), grip = () => { farmLifeV([D.x - 0.045, D.y, farmLifeDoorAt(L.doorK) + D.grip], v); return { r: v }; };
      setKeloReach(grip, 20000); try { if (!(await keloStay(600))) return false; L.doorTo = to; if (!(await farmUntil(() => L.doorK === to, 6000))) return false; return await keloStay(250); } finally { L.doorTo = to; clearKeloReach(grip); }
    }
async function farmHouseShower(alone = true) {
      const S = FARM_LIFE.shower, L = farmLife, T = farmHouseLog(); if (!farmHouseOpen()) return false;
      if (alone) { farmSay('Going in for a shower', '🚿', 'I smell like the barn. The barn smells better.'); if (!(await farmHouseEnter())) return false; }
      const l = new THREE.Vector3(), r = new THREE.Vector3(), c = keloClock();
      try {
        if (!(await farmLifeStand(S.by)) || !(await farmLifeStand(S.shut))) return false;
        farmSay('Closing the shower door', '🚿', 'The floor out there stays dry.'); if (!(await farmLifeDoor(1))) return false;
        if (!(await farmLifeStand(S.in))) return false;
        const turn = () => ({ r: farmLifeV([S.tap[0] + 0.03, S.tap[1], S.tap[2] + 0.11], r) }), tap = async on => { setKeloReach(turn, 5000); try { if (!(await keloStay(900))) return false; L.spray = on; return await keloStay(400); } finally { clearKeloReach(turn); } };
        if (!(await tap(true))) return false;
        farmSay('Having a shower', '🚿', 'Hot water, real soap. Straw goes everywhere, even here.');
        // (soaping: his hands go round over his chest and down his front)
        const soap = () => { const t = c() / 1000, x = S.in[0] - 0.24, y = 1.12 + 0.16 * Math.sin(t * 0.9); farmLifeV([x, y + 0.05 * Math.sin(t * 5), S.in[1] + 0.1 + 0.05 * Math.cos(t * 5)], l); farmLifeV([x, y - 0.05 * Math.sin(t * 5), S.in[1] - 0.1 - 0.05 * Math.cos(t * 5)], r); return { l, r }; };
        setKeloReach(soap, 10 * 60000); try { if (!(await keloStay(Math.max(12000, jobMs('farm.shower'))))) return false; } finally { clearKeloReach(soap); }
        if (!(await tap(false))) return false; if (!(await keloStay(900)) || !(await farmLifeStand(S.shut)) || !(await farmLifeDoor(0)) || !(await farmLifeStand(S.by)) || !(await farmLifeStand(S.dry.by))) return false;
        farmSay('Drying off', '🧺', 'Clean from the ears down.'); const c2 = keloClock(), dry = () => { const k = 0.05 * Math.sin(c2() / 1000 * 5), o = S.dry.at; farmLifeV([o[0], o[1] + k, o[2] + 0.1], l); farmLifeV([o[0], o[1] - k, o[2] - 0.1], r); return { l, r }; };
        setKeloReach(dry, 60000); try { if (!(await keloStay(4000))) return false; } finally { clearKeloReach(dry); }
        T.dirty = 0; T.showerDay = Math.floor(farmDayNow()); state.happiness = Math.min(100, state.happiness + 5); farmDiary('Showered at the farm', '🚿', 'I had a shower in the farmhouse after the dirty work, with the glass door shut so the floor stayed dry.');
        if (alone) await farmHouseOut(); return true;
      } finally { L.spray = false; L.doorTo = 0; }
    }
// --- The desk: the farm's papers, with his own pen
async function farmHouseDesk(what = null) {
      const S = FARM_LIFE.desk, L = farmLife, T = farmHouseLog(); if (!farmHouseOpen()) return false;
      farmSay('Going in to do the farm papers', '🗂️', what ? 'What I counted goes on paper while I still know it.' : 'A week of notes on my hand does not count as books.'); if (!(await farmHouseWash()) || !(await farmLifeStand(S.by))) return false;
      const X = farm2State(), pen = farmLifePut('pen', S.paper);
      try {
        const seat = farmLifeV(S.seat); farmLifePose({ x: seat.x, y: seat.y - (KELO_LEG_Y - KELO_THIGH_R), z: seat.z }, 'sit', farmLifeYaw(0, -1)); if (!(await keloStay(1200))) return false;
        farmSay('Writing up the farm papers', '🗂️', what || `${(X.herd || []).length} cattle, ${(X.flock || {}).n || 0} hens, ${Math.round(farmState().flour || 0)} kg of flour. It all adds up, for once.`);
        const c = keloClock(), tip = new THREE.Vector3(), hand = new THREE.Vector3(), l = new THREE.Vector3(), up = new THREE.Vector3();
        const write = () => { const t = c() / 1000, line = Math.floor(t / 4) % 9, k = (t % 4) / 4, lift = k > 0.9 ? 0.012 : 0, x = S.paper[0] - 0.07 + 0.14 * Math.min(1, k / 0.9), z = S.paper[2] - 0.07 + line * 0.016 + 0.003 * Math.sin(t * 19); farmLifeV([x, S.paper[1] + lift, z], tip); farmLifeV([x + 0.035, S.paper[1] + lift + 0.06, z + 0.055], hand); farmLifeV(S.rest, l); if (pen) { pen.position.copy(tip); pen.quaternion.setFromUnitVectors(farmLifeUpY, up.copy(hand).sub(tip).normalize()); } return { l, r: hand }; };
        setKeloReach(write, 20 * 60000); try { if (!(await keloStay(Math.max(12000, jobMs('farm.papers'))))) return false; } finally { clearKeloReach(write); farmLifeGone('pen'); }
        T.deskDay = Math.floor(farmDayNow()); farmDiary('Did the farm papers', '🗂️', what ? `I sat down at the desk in the farmhouse and wrote it up. ${what}` : `I wrote up the week at the desk in the farmhouse: ${(X.herd || []).length} cattle, ${(X.flock || {}).n || 0} hens and what is in the store.`);
        await farmLifeUp(); await farmHouseOut(); return true;
      } finally { farmLifeGone('pen'); if (L.pose) await farmLifeUp(); }
    }
// --- A short rest in the leather chair by the window, a book from the shelf in his hands
async function farmHouseRest() {
      const S = FARM_LIFE, L = farmLife, T = farmHouseLog(); if (!farmHouseOpen()) return false;
      farmSay('Going in to sit down for a while', '🪑', 'Ten minutes. The fields will still be there.'); if (!(await farmHouseWash()) || !(await farmLifeStand(S.shelf.by))) return false;
      try {
        farmSay('Taking a book from the shelf', '📖', 'The one about old machines. I know how it ends.'); await farmLifeTake('book', S.shelf.at); if (!(await farmLifeStand(S.chair.by))) return false;
        const book = farmLifeFromHands('book'), seat = farmLifeV(S.chair.seat); farmLifePose({ x: seat.x, y: seat.y - (KELO_LEG_Y - KELO_THIGH_R), z: seat.z }, 'sit', farmLifeYaw(-1, 0));
        const c = keloClock(), l = new THREE.Vector3(), r = new THREE.Vector3(), B = S.chair.book, p0 = book && book.position.clone(), q0 = book && book.quaternion.clone(), at = new THREE.Vector3(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6, farmLifeYaw(-1, 0), 0, 'YXZ'));
        const hold = () => { const k = farmLifeSmooth(c() / 900), b = 0.006 * Math.sin(c() / 1000 * 1.3), x = B[0], y = B[1] + b; farmLifeV([x, y, B[2]], at); if (book) { book.position.copy(p0).lerp(at, k); book.quaternion.copy(q0).slerp(q1, k); } farmLifeV([x + 0.03, y - 0.03, B[2] + 0.135], l); farmLifeV([x + 0.03, y - 0.03, B[2] - 0.135], r); if (book) { at.subVectors(book.position, at); l.add(at); r.add(at); } return { l, r }; };
        farmSay('Reading in the chair by the window', '📖', 'From here I can see if a cow gets out.');
        setKeloReach(hold, 20 * 60000); try { if (!(await keloStay(Math.max(12000, jobMs('farm.rest'))))) return false; } finally { clearKeloReach(hold); }
        state.health = Math.min(100, state.health + 12); state.happiness = Math.min(100, state.happiness + 5); T.restDay = Math.floor(farmDayNow());
        if (book) {   // (up with it before his chest, then into his hands from there)
          const off = keloGroup.worldToLocal(book.position.clone()), up = () => { book.position.copy(keloGroup.localToWorld(at.copy(off))); keloGroup.localToWorld(l.set(off.x + 0.135 * FARM_U, off.y - 0.03, off.z - 0.03)); keloGroup.localToWorld(r.set(off.x - 0.135 * FARM_U, off.y - 0.03, off.z - 0.03)); return { l, r }; };
          setKeloReach(up, 6000); try { await farmLifeUp(); } finally { clearKeloReach(up); } farmLife.props.delete('book'); setCarriedObject(book, 0, { from: book, lies: true }); await keloHandoffSettled();
        }
        if (await farmLifeStand(S.shelf.by)) await farmLifeDown(S.shelf.at);
        farmDiary('A short rest at the farm', '📖', 'I sat in the leather chair in the farmhouse with a book for a while, where I can see the fields, and went back out.'); await farmHouseOut(); return true;
      } finally { if (L.pose) await farmLifeUp(); farmLifeGone('book'); if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true }); }
    }

// --- A meal from the farm
function farmHouseMenu() {
      const F = farmState(), has = k => (typeof farm2StoreHas === 'function' ? farm2StoreHas(k) : 0), veg = ['potato', 'carrot', 'bean', 'squash'].find(k => has(k) >= 1), eggs = has('eggs') >= 0.5, loaf = (F.flour || 0) >= 1;
      if (!eggs) return null;
      const names = { potato: 'potatoes', carrot: 'carrots', bean: 'beans', squash: 'squash' };
      return { meal: 'fried eggs' + (veg ? ` with ${names[veg]}` : '') + (loaf ? ' and bread' : ''), from: [`eggs from my own hens`, veg && `${names[veg]} from the plots`, loaf && 'bread of my own flour'].filter(Boolean).join(', '),
        use: () => { farm2StoreTake('eggs', 0.25); if (veg) farm2StoreTake(veg, 0.4); if (loaf) F.flour = Math.max(0, Math.round((F.flour - 0.3) * 100) / 100); } };
    }
function farmHouseMealHere() { return farmLifeHere() && !state.riding && !farmBusy && Math.floor(farmDayNow()) !== farmHouseLog().mealDay && Boolean(farmHouseLog().table || farmHouseMenu()); }
// (bare steel: black iron on the black hob was not to be seen, his hand held nothing)
let farmLifeSteelMat = null;
function farmLifeSteel(pan) { if (pan) pan.traverse(o => { if (o.isMesh) o.material = farmLifeSteelMat || (farmLifeSteelMat = Object.assign(o.material.clone(), { name: 'steelpan', color: new THREE.Color(0x9ba0a5), metalness: 0.55, roughness: 0.38 })); }); return pan; }
async function farmHouseMeal() {
      const S = FARM_LIFE, T = farmHouseLog(), ready = T.table, menu = ready || farmHouseMenu(), L = farmLife; if (!menu || !farmHouseOpen()) return false;   // (ready: cooked already, the page was loaded again as he ate)
      const hour = worldNow().hour, name = hour < 10 ? 'breakfast' : hour < 16 ? 'the midday meal' : 'supper';
      if (ready) farmSay(`Going back to ${name}`, '🍽️', 'It is on the table already. Cold eggs are still eggs.'); else farmSay(`Going in to cook ${name}`, '🏡', `The farm pays me in food: ${menu.from}.`);
      try {
        if (ready) { if (!farmLifeIn() && !(await farmHouseWash())) return false; if (!(await farmLifeInside()) || !(await farmLifeStand(S.table.by))) return false; } else {
        if (!(await farmHouseWash()) || !(await farmLifeStand(S.counter.by))) return false;
        farmSay(`Fetching the eggs for ${name}`, '🥚', 'Laid this week, a hundred steps from this bowl.');
        await farmLifeTake('bowl', S.counter.at); if (!(await farmLifeStand(S.range.by))) return false;
        // (one hand on the pan's handle all the while, the other stirs. Held: a waiting clip took his arms down after a few seconds, and the spatula stood in the eggs by itself)
        const grip = new THREE.Vector3(), hold = () => ({ l: farmLifeV([S.range.pan[0] + 0.16, S.range.pan[1] + 0.055, S.range.pan[2] + 0.2], grip) });
        await farmLifeDown(S.range.set, () => farmLifePut('bowl', S.range.set)); farmLifeSteel(farmLifePut('pan', S.range.pan, -0.9)); L.cooking = true; setKeloReach(hold, 10 * 60000, { held: true });
        farmSay(`Cooking ${menu.meal}`, '🍳', 'Butter in, wait for it to stop foaming, then the eggs.'); if (!(await keloStay(2500))) return false;
        farmLifePut('eggs', S.range.pan); const spat = farmLifePut('spatula', S.range.pan), c = keloClock(), hand = new THREE.Vector3(), tip = new THREE.Vector3();
        const stir = () => { const t = c() / 1000, a = t * 1.7, x = S.range.pan[0] + Math.cos(a) * 0.05, z = S.range.pan[2] + Math.sin(a) * 0.06; farmLifeV([x, S.range.pan[1] + 0.012, z], tip); farmLifeV([x + 0.13, S.range.pan[1] + 0.22, z - 0.02], hand); if (spat) { spat.position.copy(tip); spat.quaternion.setFromUnitVectors(farmLifeUpY, hand.clone().sub(tip).normalize()); } return { l: hold().l, r: hand }; };
        setKeloReach(stir, 10 * 60000, { held: true }); try { if (!(await keloStay(Math.max(9000, jobMs('home.cook.meal'))))) return false; } finally { clearKeloReach(stir); farmLifeGone('spatula'); }
        L.cooking = false; farmLifeGone('eggs'); farmLifeGone('pan'); farmLifeGone('bowl'); menu.use(); T.table = { meal: menu.meal, from: menu.from };
        const plate = farmLifePiece('plate'); for (const k of ['eggs', 'slice']) { const q = farmLifePiece(k); if (q) { q.scale.setScalar(k === 'eggs' ? 0.75 : 1); q.position.set(k === 'eggs' ? -0.02 : 0.055, 0.004, k === 'eggs' ? 0 : 0.04); plate.add(q); } }
        await farmLifeTake('plate', S.range.set, plate); if (!(await farmLifeStand(S.table.lay))) return false;
        }
        let g = null, food = []; const set = p => { g = farmLifePut('plate', p); food = ['eggs', 'slice'].map(k => farmLifePiece(k)); food.forEach((q, i) => { q.scale.setScalar(i ? 1 : 0.75); q.position.set(i ? 0.055 : -0.02, 0.004, i ? 0.04 : 0); g.add(q); }); };
        if (ready) set(S.table.plate); else { await farmLifeDown(S.table.put, () => set(S.table.put)); if (!g) set(S.table.put); if (!(await farmLifeStand(S.table.by))) return false; }
        // eating: a piece goes up from the plate, and there is less on it every time
        const seat = farmLifeV(S.table.seat), yaw = farmLifeYaw(-1, 0); farmLifePose({ x: seat.x, y: seat.y - (KELO_LEG_Y - KELO_THIGH_R), z: seat.z }, 'eat', yaw);
        if (!ready) {   // (he draws the plate over to where he sits)
          const c = keloClock(), hand = new THREE.Vector3(), a = S.table.put, b = S.table.plate, draw = () => { const k = farmLifeSmooth((c() - 1500) / 900), x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k; farmLifeV([x, a[1], z], g.position); farmLifeV([x + 0.02, a[1] + 0.03, z + 0.11], hand); return { l: hand }; };
          setKeloReach(draw, 6000); try { if (!(await keloStay(2700))) return false; } finally { clearKeloReach(draw); farmLifeV(b, g.position); }
        }
        farmSay(`Eating ${menu.meal}`, '🍽️', `${menu.from[0].toUpperCase()}${menu.from.slice(1)}. Nothing on this plate came from a shop.`);
        const ms = Math.max(9000, jobMs('home.eat.meal')), n = 8; for (let k = 1; k <= n; k++) { if (!(await keloStay(ms / n))) return false; const s = 1 - k / n; food[0].scale.setScalar(Math.max(0.001, 0.75 * Math.min(1, s * 1.6))); food[1].scale.setScalar(Math.max(0.001, Math.min(1, s * 2.2))); }
        food.forEach(q => { q.visible = false; }); state.fullness = Math.min(100, state.fullness + 45); state.happiness = Math.min(100, state.happiness + 6);
        T.mealDay = Math.floor(farmDayNow()); T.meals++; T.table = null; if (!Array.isArray(state.mealsCooked)) state.mealsCooked = []; state.mealsCooked.unshift({ meal: menu.meal, from: menu.from, note: '', at: Date.now() }); state.mealsCooked.length = Math.min(30, state.mealsCooked.length);
        if (typeof bumpLifeStat === 'function') bumpLifeStat('mealsCooked');
        await farmLifeUp(); farmLifeGone('plate');
        farmDiary(`Cooked ${menu.meal} at the farm`, '🍳', `I took my boots off, washed my hands and cooked ${menu.meal} on the range in the farmhouse: ${menu.from}. I ate at the table by the window and went back out.`);
        await farmHouseOut(); return true;
      } finally { if (L.cooking) clearKeloReach(); L.cooking = false; if (L.pose) await farmLifeUp(); for (const k of [...L.props.keys()]) farmLifeGone(k); if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true }); }
    }
const farmLifeUpY = new THREE.Vector3(0, 1, 0);

// --- The wood stove, when it is cold: a log from the rack, three times, and a match
function farmHouseCold() { const w = farmDayInfo(farmDayNow()); return Boolean(w.frozen) || w.season === 'Winter'; }
function farmHouseBurning() { return farmHouseLog().fireTill > farmDayNow(); }
async function farmHouseStove(alone = true) {
      const S = FARM_LIFE; if (!farmHouseOpen()) return false;
      if (alone) { farmSay('Going in to light the wood stove', '🪵', 'The house should not freeze. A fire keeps the pipes and me happy.'); if (!(await farmHouseWash())) return false; }
      try {
        for (let k = 0; k < 2; k++) {
          if (!(await farmLifeStand(S.logs.by))) return false; farmSay('Taking a log from the rack', '🪵', k ? 'One more, a thick one that lasts.' : 'Dry fir. It has been in here since autumn.'); await farmLifeTake('log', S.logs.at);
          if (!(await farmLifeStand(S.stove.by))) return false; state.microPose = 'crouch_inspect'; if (!(await keloStay(1200))) return false; state.microPose = 'normal'; await farmLifeDown(S.stove.at);
        }
        farmSay('Lighting the wood stove', '🔥', 'Paper, kindling, one match. There it goes.'); state.microPose = 'crouch_inspect'; if (!(await keloStay(3500))) return false;
        farmHouseLog().fireTill = farmDayNow() + FARM_LIFE.fireH / 24; if (!(await keloStay(5000))) return false; state.microPose = 'normal';
        farmSay('Warming up by the wood stove', '🔥', 'You can hear the iron tick as it gets hot.'); if (!(await keloStay(9000))) return false;
        state.happiness = Math.min(100, state.happiness + 5); farmDiary('Lit the wood stove', '🔥', 'It was cold on the farm, so I carried logs in and lit the wood stove in the living room. I stood by it until my hands moved well again.');
        if (alone) await farmHouseOut(); return true;
      } finally { if (state.microPose === 'crouch_inspect') state.microPose = 'normal'; if (typeof carriedObject !== 'undefined' && carriedObject) setCarriedObject(null, 0, { stow: true }); }
    }

// --- A night there: after a late day on the farm, or before a harvest that waits for him. At most every third night, a harvest aside. What js/needs.js goToSleep needs of another bed
function farmHouseHarvestWaits() { return typeof farm2Chores === 'function' && farm2State().startedAt > 0 && farm2Chores().some(c => /^(harvest|pick)/.test(c.key)); }
async function farmLifeLie() {
      const S = FARM_LIFE.bed; if (!(await farmLifeStand(S.by))) return false;
      const at = farmLifeV(S.at), f = farmInFlip('farmhouse'); farmLifePose({ x: at.x, y: at.y, z: at.z }, 'sleep', f > 0 ? 0 : Math.PI, f > 0 ? -Math.PI / 2 : Math.PI / 2, 1); keloBedAt(at, f > 0 ? 0 : Math.PI, farmLifeY(), FARM_LIFE.bed.edge * FARM_U); farmHouseLog().nightDay = Math.floor(farmDayNow()); return true;
    }
function farmLifeIn() { const q = state.botPos && farmInLocal('farmhouse', state.botPos, {}); return Boolean(q) && Math.abs(q.x) < FARM_HOUSE.hw && Math.abs(q.z) < FARM_HOUSE.hd; }
// The house stands, but its files are not in yet (just after a page load): at most two minutes, then his bed in town will do
function farmHouseComing() {
      const b = farmState().buildings.farmhouse; if (!b || b.stage !== 'done' || !farmSite() || farmHouseOpen()) return false;
      const L = farmLife, now = performance.now(); if (!L.comingFrom) L.comingFrom = now; return now - L.comingFrom < 120000;
    }
function farmHouseBed(again = false) {
      if (!again) { if (!farmLifeHere() || state.riding || farmBusy) return null; const day = Math.floor(farmDayNow()), T = farmHouseLog(); if (!(worldNow().isNight && (day - T.nightDay >= FARM_LIFE.nights || farmHouseHarvestWaits()))) return null; }
      else if (!farmHouseOpen()) return null;
      const early = farmHouseHarvestWaits();
      return { farm: true, place: 'the farmhouse', asleep: 'Asleep in the farmhouse', woke: early ? 'Up early for the harvest' : 'Woke up on the farm', says: () => (early ? 'Up already. The harvest is right outside the door.' : 'I slept to the sound of the farm. The day begins at the door here.'),
        go: async () => {
          if (again && farmLifeIn()) { farmHouseLog().boots = false; if (!(await farmLifeInside())) return false; return farmLifeLie(); }   // (the page was loaded again as he slept: he stands by the bed)
          farmSay('Staying the night on the farm', '🌙', early ? 'The harvest starts early. I sleep here tonight.' : 'It got late. Tonight I sleep out here.');
          if (!(await farmHouseWash())) return false; if ((farmHouseLog().dirty || 0) >= 1) await farmHouseShower(false); if (farmHouseCold() && !farmHouseBurning()) await farmHouseStove(false);
          return farmLifeLie();
        },
        leave: async () => { if (farmLife.pose) { await farmLifeUp(); await farmHouseOut(); } } };
    }

// --- When: with the farm's other chores (js/farm2year.js farm2Chores)
function farmHouseChores(add) {
      if (!farmLifeHere()) return; const T = farmHouseLog(), day = Math.floor(farmDayNow());
      if (state.fullness < FARM_LIFE.hungry && T.mealDay !== day && (T.table || farmHouseMenu())) add(state.fullness < 45 ? 84 : 57, 'house:meal', 'Cook and eat in the farmhouse', farmHouseMeal);
      if (farmHouseCold() && !farmHouseBurning() && T.stoveDay !== day) add(39, 'house:stove', 'Light the wood stove in the farmhouse', async () => { const ok = await farmHouseStove(); if (ok) T.stoveDay = day; return ok; });
      if ((T.dirty || 0) >= 2 && T.showerDay !== day) add(43, 'house:shower', 'Shower in the farmhouse after the dirty work', farmHouseShower);
      if (day - (T.deskDay === undefined ? day - FARM_LIFE.papers : T.deskDay) >= FARM_LIFE.papers) add(33, 'house:desk', 'Do the farm papers at the desk', () => farmHouseDesk());
      if (state.health < 55 && T.restDay !== day && !worldNow().isNight) add(42, 'house:rest', 'Rest in the chair at the farmhouse', farmHouseRest);
    }
// Told by js/farm2year.js as a chore begins and ends: gloves off first for work that needs his fingers; what made him dirty
async function farmHouseChoreStart(key) { const set = workGloveWorn(); if (set && set.key === 'farmhouse' && !FARM_GLOVE_WORK.test(key) && !/^house:/.test(key)) await farmLifeGlovesHome(); }
function farmHouseChoreDone(key) { if (/^(bedstalls|scrape|deadhens|coop:muck|feedcattle|supplies)$/.test(key)) farmHouseLog().dirty = (farmHouseLog().dirty || 0) + 1; }
// Behind the stove's glass: logs in their embers and flames over them
function farmLifeFlames() {
      const c = document.createElement('canvas'), W = c.width = 128, H = c.height = 96, g = c.getContext('2d'); g.fillStyle = '#120503'; g.fillRect(0, 0, W, H); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      const bed = g.createLinearGradient(0, H, 0, H * 0.45); bed.addColorStop(0, '#ff6a18'); bed.addColorStop(1, 'rgba(120,20,4,0)'); g.fillStyle = bed; g.fillRect(0, H * 0.45, W, H);
      for (const [n, col, w, h] of [[13, 'rgba(226,72,14,0.75)', 15, 62], [11, 'rgba(255,146,36,0.8)', 9, 44], [8, 'rgba(255,226,130,0.9)', 5, 26]]) for (let i = 0; i < n; i++) { const x = 12 + rnd() * (W - 24), t = h * (0.55 + rnd() * 0.45), b = H - 14; g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, b); g.quadraticCurveTo(x - w * 0.7, b - t * 0.5, x + (rnd() - 0.5) * w * 1.6, b - t); g.quadraticCurveTo(x + w * 0.7, b - t * 0.45, x + w / 2, b); g.fill(); }
      for (const [x, y, w] of [[14, H - 17, 98], [30, H - 27, 74]]) { g.fillStyle = '#1c0b06'; g.beginPath(); g.ellipse(x + w / 2, y, w / 2, 6, 0.04, 0, 7); g.fill(); g.strokeStyle = '#ff7a20'; g.lineWidth = 1.5; g.stroke(); }
      const t = keloPictureTexture(new THREE.CanvasTexture(c)); t.flipY = false; return t;
    }
// Every frame the house is there (js/farmhouse.js farmHouseFrame): the boots, the water, the fire behind the stove's glass
function farmHouseLifeFrame(now, dt, H, shell) {
      if (!H.group) return; const L = farmLife; farmLifeBoots(H, shell);
      if (!L.fireMat) H.group.traverse(o => { if (o.isMesh && /^own\.fire/.test(o.material.name)) { const m = L.fireMat = o.material; m.emissiveMap = farmLifeFlames(); m.emissive.setHex(0xffffff); m.emissiveIntensity = 0; m.needsUpdate = true; } });   // (its picture there before it is first seen)
      L.fire = Math.max(0, Math.min(1, L.fire + (farmHouseBurning() ? dt : -dt) / 4)); if (L.fireMat && H.drawn) { L.fireMat.emissiveIntensity = L.fire * (1.1 + 0.25 * Math.sin(now * 0.011) + 0.25 * Math.sin(now * 0.027 + 1)); }
      const G = farmLifeGlovePlace(); if (G) farmInShow(G.model, H.drawn);
      farmLifeShowerFrame(now, dt, H);
      if (L.water && !L.tap) { L.tap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.21 * FARM_U, 8), new THREE.MeshStandardMaterial({ color: 0xcfe4ec, roughness: 0.05, transparent: true, opacity: 0.55 })); L.tap.name = 'farmHouse:water'; L.tap.userData.solidPass = 'water'; scene.add(L.tap); }
      if (L.tap) { L.tap.visible = L.water; if (L.water) { const t = FARM_LIFE.basin.tap; farmLifeV([t[0], t[1] - 0.115, t[2]], L.tap.position); L.tap.scale.x = 1 + 0.12 * Math.sin(now * 0.05); } }
    }
// The shower's glass door on its track, and the water: short streaks falling from the head to the tray
function farmLifeShowerFrame(now, dt, H) {
      const L = farmLife, S = FARM_LIFE.shower, D = S.door, U = FARM_U, foot = 0.25 + FARM_HOUSE.up * U;
      if (!L.door || L.door.parent !== H.group) { L.door = farmLifePiece('showerdoor'); if (!L.door) return; delete L.door.userData.solidPass; L.door.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.castLocked = o.userData.fcamKeep = true; } }); H.group.add(L.door); }
      L.doorK = Math.max(0, Math.min(1, L.doorK + Math.sign(L.doorTo - L.doorK) * Math.min(Math.abs(L.doorTo - L.doorK), dt / 1.4))); const z = farmLifeDoorAt(L.doorK) * U;
      if (L.door.position.z !== z) { L.door.position.set(D.x * U, foot, z); L.door.updateWorldMatrix(true, true); if (typeof solidLookAll === 'function') L.door.traverse(o => { if (o.isMesh && solid.recs.has(o)) solidLookAll(o); }); }   // (his body is told at once, as with the front door)
      if (!L.spray) { if (L.drops) L.drops.visible = false; return; }
      const n = 260; if (!L.drops) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); L.drops = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xeef7fa, transparent: true, opacity: 0.8 })); L.drops.name = 'farmHouse:shower'; L.drops.frustumCulled = false; L.drops.userData.solidPass = 'water'; }
      if (L.drops.parent !== H.group) H.group.add(L.drops); L.drops.visible = true; const P = L.drops.geometry.attributes.position, a = P.array, h = S.head;
      for (let i = 0; i < n; i++) { const w = i * 2.39996, q = Math.sqrt((i + 0.5) / n), f = ((now * 0.0017 + i * 0.618) % 1), e = Math.min(1, f + 0.05), at = (k, j) => { const s = q * (0.09 + 0.13 * k); a[j] = (h[0] + Math.cos(w) * s + 0.05 * k) * U; a[j + 1] = foot + (h[1] + (0.06 - h[1]) * k * k) * U; a[j + 2] = (h[2] + Math.sin(w) * s) * U; }; at(f, i * 6); at(e, i * 6 + 3); }
      P.needsUpdate = true;
    }
function farmHouseSounds() {
      const L = farmLife; if (!farmHouse.group) return; const at = (k, s, p) => { const v = farmLifeV(p); keloSoundLoop(k, s, v.x, v.y, v.z); };
      if (L.water) at('farmtap', 'water', FARM_LIFE.basin.at); if (L.spray) at('farmshower', 'water', [-5.9, 1, -4.1]); if (L.cooking) at('farmrange', 'sizzle', FARM_LIFE.range.pan); if (L.fire > 0.5) at('farmstove', 'fire', FARM_LIFE.stove.at);
    }
