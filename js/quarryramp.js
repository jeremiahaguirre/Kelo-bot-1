// Kelo-bot-1 — js/quarryramp.js
// Loaded after shotrock.js. The ramp up to the crusher's hopper (BUG-597): he backs the dump truck up between walls of concrete blocks and tips the shot rock
// straight in. It was tipped at the foot of the hopper, whose rim stands higher than the tray, and nothing lifted it in. Built with the crusher (stage 4).
// The model: tools/blender/vehicles/quarryramp.py -> assets/models/vehicles/quarryramp.glb, sizes below in metres, the same as there.
const QUARRY_RAMP = {
  top: 2.75, level: 7, grade: 0.15, half: 2, wall: 0.8, gap: 0.1,   // gap: between its head wall and the hopper
  axle: 0.67,                                                       // the truck's last axle stands so far from the edge, its tyres against the timber
  yard: 4.2                                                         // from the ramp's foot to the truck's middle where it stands on the yard, before and after
};
const QUARRY_RAMP_PACE = 2.4;   // units a second (5.4 km/h)
const QUARRY_HOPPER = { x: [-7.5, -3.46], top: 3.38, low: 2.02, half: [1.32, 0.68] };   // inside it, metres in the crusher's frame (js/quarryplant.js QP_CRUSHER)

// Where it is: { x (its edge at the hopper), z, y (the yard there), foot, truck, yard (x of the ramp's foot, and of the truck up at the hopper and down on the yard) }, or null
function quarryRamp(Q = typeof state !== 'undefined' && state && state.quarry) {
      if (!Q || !(Q.stage >= 4) || typeof SITE === 'undefined' || !SITE.quarry || typeof QP_CRUSHER === 'undefined') return null;
      const K = quarryRamp, W = QUARRY_RAMP, U = QP_U, S = SITE.quarry.crusher, v = typeof qmPlant === 'function' ? qmPlant('crusher') : null, set = v && v.qpSet;
      const cx = set ? v.x : S.x - 6.2 - QP_CRUSHER.feedEnd * U, cz = set ? v.z : S.z;
      if (K.at && K.cx === cx && K.cz === cz) return K.at;
      const x = cx + (QP_CRUSHER.feedEnd - 0.02 - W.gap) * U, foot = x - (W.level + W.top / W.grade) * U;
      K.cx = cx; K.cz = cz;
      return (K.at = { x, z: cz, cx, y: getAnalyticalGroundHeight(cx, cz), foot, truck: x - (W.axle + 2.68) * U, yard: foot - W.yard * U });
    }
// How high its drive way is over (x, z), or null beside it (js/quarry.js quarryFloorAt: wheels and feet stand on it)
function quarryRampAt(x, z) {
      const R = quarryRamp(); if (!R) return null;
      const W = QUARRY_RAMP, s = R.x - x, U = QP_U;
      if (s < 0 || x < R.foot || Math.abs(z - R.z) > (W.half + W.wall) * U) return null;
      return R.y + W.top * U - Math.max(0, s - W.level * U) * W.grade;
    }

// --- As it is drawn --------------------------------------------------------------------------------------
function quarryRampModel() {
      const b = group(), U = QP_U;
      for (const [w, h, d, x, y, z] of quarryRampBoxes()) b.add(at(mesh(new THREE.BoxGeometry(w * U, h * U, d * U), 0xa9a69e, { roughness: 0.92 }), x * U, y * U, z * U));
      return miniature(b, {});
    }
if (typeof vglbWrapBuilder === 'function') quarryRampModel = vglbWrapBuilder(quarryRampModel, () => 'quarryramp.glb');
// Into the quarry's own group (js/quarry.js quarryBuild3D), with the walls to walk and drive round
function quarryRampBuild(to, addObs) {
      const R = quarryRamp(); if (!R || typeof group !== 'function') return;
      const W = QUARRY_RAMP, U = QP_U, len = R.x - R.foot, g = new THREE.Group(), m = quarryRampModel();
      g.name = 'ramp to the crusher'; g.position.set(R.x, R.y, R.z); m.scale.multiplyScalar(1 / (m.userData.mini || m).getWorldScale(new THREE.Vector3()).x); g.add(m);
      m.traverse(o => { if (o.isMesh) o.userData.plantLabel = 'Ramp to the crusher (concrete blocks, 1.6 x 0.8 x 0.8 m)'; });
      // crushed rock between the walls, packed: up the slope and level, its foot run out into the yard
      const w = W.half * U, t = W.top * U, l = W.level * U, e = 2.5, p = [[-len - e, -e * W.grade], [-l, t], [-0.8 * U, t]], pos = [], ix = [];
      p.forEach(([x, y], i) => { pos.push(x, y, -w, x, y, w); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => i % 3 ? [] : [pos[i] / 3, pos[i + 2] / 3]), 2)); f.setIndex(ix); f.computeVertexNormals();
      const fill = new THREE.Mesh(f, typeof floorMaterial === 'function' ? floorMaterial('gravel', { snow: true }) : new THREE.MeshStandardMaterial({ color: 0x8d8a83, roughness: 0.96 }));
      fill.receiveShadow = true; fill.name = 'ramp fill'; fill.userData.plantLabel = 'Ramp to the crusher (crushed rock, 15 %)'; fill.userData.solidPass = 'a ramp he drives up'; g.add(fill); to.add(g);
      if (typeof obstacleBox === 'function') for (const s of [-1, 1]) addObs(obstacleBox(R.x - len / 2, R.z + s * (W.half + W.wall / 2) * U, len / 2, W.wall / 2 * U, { quarry: true, part: 'ramp wall' }));
      if (quarryRampFar.now && quarryRampFar.now.far) quarryRampFar.now.far.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      quarryRampFar.now = { m, g, far: null, was: null, x: R.x - len / 2, z: R.z };
      quarryRampClear();
    }
// From further off (QUARRY_RAMP_FAR units) it is two shapes and not four (js/quarrydrill.js quarryJoin): its blocks, without the faces nobody sees, one against
// the other, under the fill and on the ground; its timber and steel. Its shadow is that of its plain outline
const QUARRY_RAMP_FAR = 30;
const quarryRampFar = { now: null };
// The outline: [w, h, d, x, y, z], metres, the ramp's own frame (as quarryRampModel draws it)
function quarryRampBoxes() {
      const W = QUARRY_RAMP, len = W.level + W.top / W.grade, out = [];
      for (const s of [-1, 1]) for (let c = 0; c < 4; c++) { const far = c ? W.level + (W.top - Math.max(0, c * 0.8 - 0.42)) / W.grade : len; out.push([far, 0.8, W.wall, -far / 2, c * 0.8 + 0.4, s * (W.half + W.wall / 2)]); }
      out.push([0.8, W.top, W.half * 2, -0.4, W.top / 2, 0], [0.19, 0.2, 3.1, -0.11, W.top + 0.1, 0]); return out;
    }
// Its blocks as they are laid (tools/blender/vehicles/quarryramp.py), each { min, max } in units
function quarryRampBlocks() {
      const W = QUARRY_RAMP, B = 0.8, U = QP_U, end = c => c ? -W.level - (W.top - Math.max(0, c * B - 0.42)) / W.grade : -W.level - W.top / W.grade, out = [], put = (x0, x1, y0, y1, z0, z1) => out.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0).multiplyScalar(U), new THREE.Vector3(x1, y1, z1).multiplyScalar(U)));
      for (const [z0, z1] of [[W.half, W.half + W.wall], [-W.half - W.wall, -W.half]]) for (let c = 0; c < 4; c++) for (let x = 0, i = 0; x > end(c) + 0.5; i++) { const nx = x - (i === 0 && c % 2 ? 0.8 : 1.6); put(nx, x, c * B, (c + 1) * B, z0, z1); x = nx; }
      for (let c = 0; c < 3; c++) for (const [a, b] of c % 2 ? [[-2, -0.4], [-0.4, 1.2], [1.2, 2]] : [[-2, -1.2], [-1.2, 0.4], [0.4, 2]]) put(-B, 0, c * B, (c + 1) * B, a, b);
      put(-B, 0, 3 * B, W.top, -W.half, W.half); return out;
    }
// The corners of `g` (its index) without the faces that lie against another block, the fill or the ground. Units, the ramp's own frame
function quarryRampSeen(g) {
      const W = QUARRY_RAMP, U = QP_U, P = g.attributes.position, I = g.index, blocks = quarryRampBlocks(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), N = new THREE.Vector3(), m = new THREE.Vector3(), out = [];
      const fill = p => p.x < -W.wall * U && Math.abs(p.z) < W.half * U && p.y < W.top * U - Math.max(0, -p.x - W.level * U) * W.grade - 0.02;
      for (let i = 0; i < I.count; i += 3) {
        a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2));
        N.subVectors(b, a).cross(m.subVectors(c, a)).normalize().multiplyScalar(0.03); m.copy(a).add(b).add(c).divideScalar(3); v.copy(m).sub(N); const own = blocks.find(q => q.containsPoint(v));
        if (![m, a, b, c].every(p => { v.copy(p).lerp(m, 0.06).add(N); return v.y < 0 || fill(v) || blocks.some(q => q !== own && q.containsPoint(v)); })) out.push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
      }
      return out;
    }
function quarryRampFarModel(K) {
      const far = quarryJoin(K.m, K.g, true), U = QP_U, pos = [], ix = [];
      for (const m of far.children) {
        if (/^concrete/.test(m.material.name)) { m.geometry.setIndex(quarryRampSeen(m.geometry)); far.tone = m.material; }
        m.castShadow = false; m.userData.castLocked = true;
      }
      if (typeof KeloVehicleShadowLayers !== 'function') { far.children.forEach(m => { m.castShadow = true; }); return far; }
      for (const [w, h, d, x, y, z] of quarryRampBoxes()) { const q = new THREE.BoxGeometry(w * U, h * U, d * U).translate(x * U, y * U, z * U), base = pos.length / 3; pos.push(...q.attributes.position.array); for (const i of q.index.array) ix.push(base + i); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeBoundingSphere();
      const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));   // (only the shadow's pass sees it, as the vehicles': js/vehiclebudget.js)
      s.name = 'shadow'; s.castShadow = true; s.receiveShadow = false; s.raycast = () => {}; s.layers = new KeloVehicleShadowLayers(s);
      Object.assign(s.userData, { vehicleShadow: true, castLocked: true, realModel: true, solidPass: true }); far.add(s);
      return far;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const K = quarryRampFar.now; if (!K || !K.g.parent) return;
      if (!K.far) { if (!K.m.userData.glbModel) return; K.far = quarryRampFarModel(K); }
      if (K.far.tone) quarryToneFresh(K.far.tone);
      const far = quarryFarOff(K.x, K.z, K.was, QUARRY_RAMP_FAR); if (K.was !== far) { K.was = far; K.g.remove(far ? K.m : K.far); K.g.add(far ? K.far : K.m); }   // (what does not show is out of the scene)
    });
// What stood where the ramp is: old saves have the dump truck there, where it tipped before the hopper. Down on the yard, at the ramp's foot
function quarryRampClear() {
      const R = quarryRamp(), W = QUARRY_RAMP; if (!R) return;
      let n = 0;
      for (const v of state.vehicles || []) {
        if (state.riding === v.id || v.llHaul || v.kind === 'crusher' || v.kind === 'screenplant' || v.x < R.foot - 6 || v.x > R.x + 4 || Math.abs(v.z - R.z) > (W.half + W.wall) * QP_U + 3) continue;
        if (v.kind === 'truck' && !(state.vehicles.some(o => o !== v && Math.hypot(o.x - R.yard, o.z - R.z) < 12))) Object.assign(v, { x: R.yard, z: R.z, rotY: Math.PI });
        else Object.assign(v, { x: R.foot + 8 + 13 * n++, z: R.z + 14, rotY: 0 });
      }
      const p = state.botPos; if (p && !state.riding && Math.abs(p.z - R.z) < (W.half + W.wall) * QP_U + 0.8 && p.x > R.foot - 1 && p.x < R.x + 0.5 && Math.abs(p.z - R.z) > W.half * QP_U - 0.8) { p.z = R.z + (p.z < R.z ? -1 : 1) * ((W.half + W.wall) * QP_U + 1.6); if (state.targetPos) Object.assign(state.targetPos, { x: p.x, z: p.z }); }
    }

// --- Up it, and in --------------------------------------------------------------------------------------
// Straight between the yard and the hopper, from where the truck stands: what it is off the ramp's line and heading is gone before the foot
function quarryRampWay(from, toX, R, back) {
      const x0 = from.x, dz = from.z - R.z, dh = Math.atan2(Math.sin(from.h - Math.PI * 1.5), Math.cos(from.h - Math.PI * 1.5)), L = Math.abs(toX - x0), near = Math.min(L, W_NEAR);
      const s3 = q => q * q * (3 - 2 * q), T = L / QUARRY_RAMP_PACE + 1.2, a = 0.6 / T;
      // (gets under way and comes to a stop, 0.6 s each)
      const go = p => { const v = 1 / (1 - a); return p < a ? v * p * p / (2 * a) : p > 1 - a ? 1 - v * (1 - p) * (1 - p) / (2 * a) : v * (p - a / 2); };
      return { ms: T * 1000, look: quarryRampLook(R), at: p => {
        const s = go(p) * L, q = back ? Math.min(1, s / near) : 1, x = x0 + Math.sign(toX - x0) * s, z = R.z + dz * (1 - s3(q));
        const lean = back && q < 1 ? Math.atan(dz * 6 * q * (1 - q) / near) : 0, own = back ? dh * Math.max(0, 1 - s / 3) : dh * (1 - Math.min(1, s / 6));
        return { x, z, h: Math.PI * 1.5 + lean + own };
      } };
    }
const W_NEAR = 7;
// What is looked out for on the way (js/vehiclesolid.js vsClock): every other vehicle, but not the walls 0.75 m beside him and the hopper the tray goes out
// over, which are where the way was laid out for (tests/quarry-ramp.test.js measures the room to both)
function quarryRampLook(R) {
      return {
        drawn: () => ({ max: 0, sum: 0, at: null }),
        get around() { const p = state.botPos, W = vsAround([], p.x, p.z, 9); return { ...W, vehicles: W.vehicles.filter(w => w.id !== state.riding && !(w.id && (state.vehicles.find(v => v.id === w.id) || {}).kind === 'crusher')) }; }
      };
    }
// The loaded truck to the ramp's foot, back up it, the load into the hopper, and down again. 'out of reach' when it could not get there
async function quarryTipIntoHopper(tr, on, say, work) {
      const R = quarryRamp(), at = { x: R.yard, z: R.z };
      const there = () => Math.abs(tr.x - at.x) < 1.6 && Math.abs(tr.z - at.z) < 0.5 && Math.abs(Math.atan2(Math.sin((tr.rotY || 0) - Math.PI), Math.cos((tr.rotY || 0) - Math.PI))) < 0.07;   // (within the room it has beside the walls)
      if (!there()) await driveVehicle(tr, at, say, { ...on, stayIn: true, rotY: Math.PI });
      if (!there()) { if (state.riding === tr.id) await farmUnboard(tr); return false; }
      return quarryInSeat(tr, async () => {
        const pose = () => ({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY });
        state.speechBubble = 'Backing up the ramp, slowly, straight between the walls.'; renderAllUI();
        if (!(await tripReverse(tr, { x: R.truck, z: R.z }, QUARRY_RAMP_PACE, [], quarryRampWay(pose(), R.truck, R, true)))) { await tripReverse(tr, at, QUARRY_RAMP_PACE, [], quarryRampWay(pose(), R.yard, R, false)); return false; }
        await truckTip(tr, 2.4, { noPile: true, rock: true, each: (k, from) => { shotRockTip.share = k; shotRockTumble(from, R, k); } });
        tr.load = 0; work.delivered = true; state.quarry.crush = { tipped: Date.now(), until: 0 };   // (in the hopper: a reload on the way down does not lose it)
        shotRockTip.share = 0; if (typeof renderVehicles3D === 'function') renderVehicles3D(); savePersistentBrainState();
        await tripReverse(tr, at, QUARRY_RAMP_PACE, [], quarryRampWay(pose(), R.yard, R, false));
        return true;
      }, say);
    }
