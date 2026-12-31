// Kelo-bot-1 — js/followrig.js
// Loaded after js/followcam.js. Follow while anything he sits in, on or stands on drives, works or flies (Jeremiah, 2026-12-30: "follow the whole vehicle from
// behind", BUG-729): the whole of it in the picture, from behind along its way and a little from above, its trailer, tool, load, boom and rotor too.
//   - What it is made of is measured, never listed: the box round every drawn mesh of the vehicle and of what hangs on it, in the vehicle's own frame, a few
//     meshes a frame. How far off and how high the lens stands follows from that box, the picture's width and height, and nothing else (fcamRigPlace).
//   - A boom that swings or a bucket that goes up and down does not move the view: the box is the largest of the last FCAM_RIG.hold seconds.
//   - Behind is behind the vehicle itself, by its nose and not by the way it rolls: backing up, the lens stays behind its tail and all of it stays seen.
// The lens still moves by js/followcam.js fcamLensStep, never through a wall or the ground; what stands between fades. Through his eyes and on foot: nothing of this.

const FCAM_RIG = {
  room: 0.84, inRoom: 0.95, inOff: 0.1,   // (in: inside a building, where there is little room behind it: it fills more of the picture, seen from behind and not from the ceiling)
               // the box fills at most this share of the picture's width and height
  off: 0.3,          // ...and does so still when the lens is this far (radians) off behind, as in a bend
  hold: 9,           // seconds a boom stays counted where it was
  near: 1,           // the same of a tool he is backing up to
  low: 0.26, high: 0.4, // how steeply it looks down
  many: 40,          // meshes measured a frame
  list: 700,         // ms between two looks at what hangs on it
  swing: 2.6, turn: 1.4, // how briskly it comes round behind, and at most how fast (radians a second)
  pull: 2.2,         // how fast the distance follows
  most: 110,         // never further off than that
  go: [1.2, 2.8], goTurn: 1, goOut: 0.45, goTop: 19, goMost: 5, goCap: 22,   // the way from his door to behind it: seconds (least, most), radians a second on the average, and the share of it in which it is far enough off to see all of it; the lens's top speed on it (units a second), for which it takes up to so many seconds; and never faster than goCap, also when what it goes round grows or drives off meanwhile: then it takes longer
  slack: 0.05        // what it looks at stays this near its middle, as a share of the distance: braking hard it ran on 2 u past a scooter, in and out again
};
const fcamRig = {
  root: null, roots: [], meshes: [], at: 0, listAt: -1e9, run: null, a: null, b: null, turnAt: 0, lo: [0, 0, 0], hi: [0, 0, 0], raw: null,
  yawV: 0, off: 0, zoom: 1, wrote: null, base: 0, pitch: 0, ver: 0, go: null, along: new Map()
};
const fcamRigHead = new THREE.Vector3();

// What carries him now: the group of the vehicle he drives or flies, the Kuber he rides in, the forklift he is on inside the Workshop; else null
// (on the forklift inside he drives without state.riding, his clip says so: by 'sits' alone it was never found there, and the lens hung at walking distance behind his head)
function fcamAtWheel() { const c = typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null; return Boolean(c && c.A && c.A.name === 'drive' && c.phase === 'loop'); }
function fcamRigRoot() {
  if (typeof state === 'undefined') return null;
  if (typeof laTrip !== 'undefined' && laTrip.kuber) return laTrip.kuber;
  const M = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes : null; if (!M) return null;
  let m = state.riding ? M[state.riding] : null;
  if (!m && typeof forkliftBusy !== 'undefined' && forkliftBusy && (fcamSits() || fcamAtWheel())) {
    const k = keloGroup.position; for (const v of state.vehicles || []) if (v.kind === 'forklift' && M[v.id] && Math.hypot(M[v.id].position.x - k.x, M[v.id].position.z - k.z) < 1.6 && Math.abs(M[v.id].position.y - k.y) < 2.5) { m = M[v.id]; break; }
  }
  return m && m.isObject3D && m.visible !== false && m.parent ? m : null;
}
// It and everything that goes along with it: the trailer on its hitch, the tool on its arms, the wing on the crane's hook, and any vehicle that stands on it
function fcamRigRoots(root, out) {
  out.length = 0; out.push(root);
  const M = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes : {}, add = m => { if (m && m.isObject3D && m.visible !== false && m.parent && !out.includes(m)) out.push(m); };
  const h = state.tripState && state.tripState.hitch; if (h && h.tow === state.riding) add(M[h.trailer]);
  if (typeof maintTow !== 'undefined' && maintTow && maintTow.tow && maintTow.tow.id === state.riding) add(M[maintTow.v.id]);   // (what he tows, on the chain or the wheel-lift: only its roof was in the picture, at the lower edge)
  if (typeof farmImplMeshes !== 'undefined') for (const k in farmImplMeshes) if (farmImplMeshes[k].userData.vsVehicle) add(farmImplMeshes[k]);
  if (typeof workshopTrip !== 'undefined' && workshopTrip.trailer) add(workshopTrip.trailer.mesh);
  if (typeof planeCrane !== 'undefined' && planeCrane.slings && planeCrane.rig && planeCrane.rig === root) add(planeCrane.slings);
  const R = fcamRig; if (R.root === root && R.raw) {
    const p = root.position, c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), a = R.lo, b = R.hi, on = out.length;
    for (const id in M) { const q = M[id]; if (!q || q === root || !q.position) continue; const x = q.position.x - p.x, z = q.position.z - p.z, u = x * c - z * s, w = x * s + z * c; const was = R.along.get(q); if (!was && !(u > a[0] && u < b[0] && w > a[2] && w < b[2] && q.position.y > p.y + 0.35)) continue;
      // (it only stands close by, on higher ground: it does not go along, so it never belonged to it, and what was measured with it is forgotten. A snowmobile set off with a neighbour in its box, seen from twice as far)
      // (by how far it is from the one that carries it, itself or its trailer: that stays the same in a bend too)
      const off = r => Math.hypot(q.position.x - r.position.x, q.position.z - r.position.z);
      if (!was) { const by = out.slice(0, on).sort((i, j) => off(i) - off(j))[0]; R.along.set(q, { by, off: off(by) }); } else if (was.not) continue; else if (Math.abs(off(was.by) - was.off) > 0.5) { was.not = true; R.a = R.b = null; continue; }
      add(q); }
  }
  return out;
}
function fcamRigShows(o) {
  if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return false;
  const f = fcamFades.get(o), m = f ? f.own : o.material, q = Array.isArray(m) ? m[0] : m;
  return Boolean(q) && q.visible !== false && q.colorWrite !== false && !(q.transparent && (q.opacity < 0.15 || q.blending === THREE.AdditiveBlending));
}
function fcamRigList() {
  const R = fcamRig, L = [], door = R.root.userData.door;   // (its door, open as he gets in, is no part of its width)
  const go = o => { if (o.visible === false || o === keloGroup || o === door || o.isLight) return; if (fcamRigShows(o)) L.push(o); for (const k of o.children) go(k); };
  fcamRigRoots(R.root, R.roots).forEach(go); R.meshes = L; R.ver++;
}
// One mesh into the box so far, in the frame of the vehicle: along its nose, up, to its right
function fcamRigAdd(o, B) {
  const G = o.geometry, inst = o.isInstancedMesh; let b;
  if (inst) { if (!o.boundingBox) o.computeBoundingBox(); b = o.boundingBox; } else { if (!G.boundingBox) G.computeBoundingBox(); b = G.boundingBox; }
  if (!b || !(b.max.x >= b.min.x)) return;
  const m = o.matrixWorld.elements, r = fcamRig.root.matrixWorld.elements, l = Math.hypot(r[0], r[2]) || 1, fx = r[0] / l, fz = r[2] / l;
  const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, ex = (b.max.x - b.min.x) / 2, ey = (b.max.y - b.min.y) / 2, ez = (b.max.z - b.min.z) / 2;
  const x = m[0] * cx + m[4] * cy + m[8] * cz + m[12] - r[12], y = m[1] * cx + m[5] * cy + m[9] * cz + m[13] - r[13], z = m[2] * cx + m[6] * cy + m[10] * cz + m[14] - r[14];
  const put = (i, ax, ay, az) => { const c = x * ax + y * ay + z * az, e = Math.abs(m[0] * ax + m[1] * ay + m[2] * az) * ex + Math.abs(m[4] * ax + m[5] * ay + m[6] * az) * ey + Math.abs(m[8] * ax + m[9] * ay + m[10] * az) * ez; if (c - e < B[i]) B[i] = c - e; if (c + e > B[i + 3]) B[i + 3] = c + e; };
  put(0, fx, 0, fz); put(1, 0, 1, 0); put(2, -fz, 0, fx);
}
const fcamRigNone = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
function fcamRigInto(A, B) { for (let i = 0; i < 3; i++) { if (B[i] < A[i]) A[i] = B[i]; if (B[i + 3] > A[i + 3]) A[i + 3] = B[i + 3]; } }
// (he himself: on a bicycle most of what there is to see)
function fcamRigHim(B) {
  const r = fcamRig.root.matrixWorld.elements, l = Math.hypot(r[0], r[2]) || 1, fx = r[0] / l, fz = r[2] / l, h = keloHead.getWorldPosition(fcamRigHead), x = h.x - r[12], z = h.z - r[14], u = x * fx + z * fz, w = z * fx - x * fz;
  if (!(Math.hypot(x, z) < 12)) return;
  fcamRigInto(B, [u - 0.4, Math.min(h.y - r[13] - 0.4, 0.5), w - 0.4, u + 0.4, h.y - r[13] + 0.45, w + 0.4]);
}
function fcamRigLetGo() { const R = fcamRig; R.indoors = false; if (R.root) { R.root = null; R.go = null; R.raw = null; R.meshes = []; R.roots.length = 0; R.ver++; } }
// Measured each frame, a piece of it. False: nothing carries him
function fcamRigStep(dt) {
  const R = fcamRig, root = fcamRigRoot(), now = performance.now();
  if (!root) { fcamRigLetGo(); return false; }
  R.indoors = !state.riding && !(typeof laTrip !== 'undefined' && laTrip.kuber);
  if (R.root !== root) {
    R.root = root; R.raw = null; R.a = R.b = null; R.yawV = 0; R.off = 0; R.zoom = 1; R.go = null; R.begun = false; R.along = new Map(); R.wrote = null; R.base = exploreCam.goal.dist; R.pitch = exploreCam.goal.pitch; R.turnAt = now; R.seen = R.lift = R.liftTo = R.lowT = R.shutT = R.side = R.sideTo = R.backT = R.swingT = R.lateT = 0; R.bad = []; R.badAt = null; R.near = R.nearTo = 1; R.pick = null;
    root.updateWorldMatrix(true, true); fcamRigList(); R.listAt = now; R.at = 0; R.run = fcamRigNone();
    for (const o of R.meshes) fcamRigAdd(o, R.run); fcamRigDone(now);
    if (R.raw) for (let i = 0; i < 3; i++) { R.lo[i] = R.raw[i]; R.hi[i] = R.raw[i + 3]; }
  }
  if (R.at >= R.meshes.length) { if (R.at) fcamRigDone(now); if (now - R.listAt > FCAM_RIG.list) { R.listAt = now; fcamRigList(); } R.at = 0; R.run = fcamRigNone(); }
  for (let n = 0; n < FCAM_RIG.many && R.at < R.meshes.length; n++) fcamRigAdd(R.meshes[R.at++], R.run);
  if (!R.raw) return false;
  // (what grows is taken in quickly, what shrinks given back slowly)
  for (let i = 0; i < 3; i++) { const a = R.raw[i], b = R.raw[i + 3]; R.lo[i] += (a - R.lo[i]) * fcamDamp(a < R.lo[i] ? 3 : 0.7, dt); R.hi[i] += (b - R.hi[i]) * fcamDamp(b > R.hi[i] ? 3 : 0.7, dt); }
  return true;
}
function fcamRigDone(now) {
  const R = fcamRig, B = R.run; if (!(B[3] > B[0])) return;
  fcamRigHim(B);
  // (a tool he is backing up to is in the picture with it, and comes nearer: as it stands now, not where it stood. Held like a boom, a wagon of 17 u was looked at from 50 u off for a quarter of a minute after it was on)
  const near = typeof farmImplState !== 'undefined' && farmImplState.coupling;
  if (!R.a || now - R.turnAt > (near ? FCAM_RIG.near : FCAM_RIG.hold) * 1000) { R.b = R.a || B.slice(); R.a = B.slice(); R.turnAt = now; } else fcamRigInto(R.a, B);
  const W = R.a.slice(); fcamRigInto(W, R.b); R.raw = W;
}
// How far off its middle the lens has to stand for a box (half its length, height and width) to fit in the picture, from off radians beside behind, looking down by
// pitch; th and ta: the tangents of half the picture's height and width that it may fill
function fcamRigDist(l, h, w, pitch, off, th, ta) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch), co = Math.cos(off), so = Math.abs(Math.sin(off));
  // (by its symmetry the corners on the lens's side decide: each with its height up or down)
  let D = 0;
  for (const u of [-l, l]) for (const r of [-w, w]) for (const y of [-h, h]) {
    const to = (-u * co + r * so) * cp + y * sp, x = Math.abs(u * so + r * co), v = Math.abs((u * co - r * so) * sp + y * cp);
    D = Math.max(D, to + Math.max(x / ta, v / th));
  }
  return D;
}
// Where the lens belongs for such a box: { dist, pitch }. As low as it may be with the way ahead still seen over its roof, from about its own length on before it
function fcamRigPlace(l, h, w, off, fov, aspect, out = {}) {
  const least = fcamRig.indoors ? FCAM_RIG.inOff : FCAM_RIG.off, th = Math.tan(fov * Math.PI / 360) * (fcamRig.indoors ? FCAM_RIG.inRoom : FCAM_RIG.room), ta = th * aspect; let p = FCAM_RIG.low, D = 0;
  for (; ; p += 0.03) {
    D = Math.max(fcamRigDist(l, h, w, p, least, th, ta), off > least ? fcamRigDist(l, h, w, p, off, th, ta) : 0);   // (seen from the side a car needs less room: it came nearer in every bend)
    const over = D * Math.sin(p) - h; if (p >= FCAM_RIG.high || (over > 0 && (D * Math.cos(p) + l) * 2 * h / over <= 14 + 3 * l)) break;
  }
  out.dist = Math.min(FCAM_RIG.most, D); out.pitch = p; return out;
}
// The middle of the box, in the world
function fcamRigMid(out) {
  const R = fcamRig, p = R.root.parent && R.root.parent !== scene ? R.root.getWorldPosition(out) : out.copy(R.root.position), a = R.root.rotation.y, c = Math.cos(a), s = Math.sin(a), u = (R.lo[0] + R.hi[0]) / 2, w = (R.lo[2] + R.hi[2]) / 2;
  return out.set(p.x + c * u + s * w, p.y + (R.lo[1] + R.hi[1]) / 2, p.z - s * u + c * w);
}
// A house or a wall behind it: over that, as high as it takes to stand back all the way, before the lens is drawn in and cuts the vehicle off; down again once there has been room
const FCAM_RIG_LIFTS = [0.18, 0.36, 0.54, 0.75, 0.95], FCAM_RIG_IN_LIFT = 0.36, FCAM_RIG_DOWN_S = 2.5, FCAM_RIG_AHEAD_S = 1.2, FCAM_RIG_TURN_MOST = 0.6;
function fcamRigLiftIn(yaw, dist, dt) {
  const R = fcamRig; R.liftAt = (R.liftAt || 0) - dt; if (R.liftAt > 0) return; R.liftAt = 0.15;
  // (now, and where it will be in a moment: backing up to a wall the lens is over it by the time it would be drawn in)
  const S = fcamView.s, v = exploreCam.goalSpeed, w = { x: 0, y: S.y, z: 0 }, ahead = v ? FCAM_RIG_AHEAD_S : 0; w.x = S.x + (v ? v.x : 0) * ahead; w.z = S.z + (v ? v.z : 0) * ahead;
  // (and round behind it by then: turning beside a building it swung into the corner, and was over it only after it had been drawn in: a grain truck cut off twice in one bend)
  const turn = Math.max(-FCAM_RIG_TURN_MOST, Math.min(FCAM_RIG_TURN_MOST, R.yawV * FCAM_RIG_AHEAD_S)), yaw1 = yaw + turn, moves = v && Math.hypot(v.x, v.z) > 0.3 || Math.abs(turn) > 0.05;
  const room = l => { const p = R.pitch + l, c = Math.cos(p), d = { x: Math.sin(yaw) * c, y: Math.sin(p), z: Math.cos(yaw) * c }, r = fcamCast(S, d, 0.1, dist + 1); if (!moves || r <= dist + 0.6) return r; d.x = Math.sin(yaw1) * c; d.z = Math.cos(yaw1) * c; return Math.min(r, fcamCast(w, d, 0.1, dist + 1)); };
  const lifts = FCAM_RIG_LIFTS.filter(l => l <= FCAM_RIG_IN_LIFT), free = l => room(l) > dist + 0.6, want = R.liftTo || 0; R.lowT = 0.15 + (R.lowT || 0); if (!free(0)) R.lowT = 0;
  if (!R.lowT && !(want && free(want))) { R.shutT = (R.shutT || 0) + 0.15; if (R.shutT >= 0.3) {
    // (none free all the way: the one with clearly the most room)
    let up = lifts.find(free); if (!up) { let most = room(want) + 0.15 * dist; up = want; for (const l of lifts) { const r = Math.min(room(l), dist); if (r > most) { most = r + 0.05 * dist; up = l; } } } R.liftTo = up; } } else R.shutT = 0;
  if (want && R.lowT > FCAM_RIG_DOWN_S) R.liftTo = 0;
}
// In the open air (BUG-793; Jeremiah: "follow the whole vehicle from behind"). It climbed to 77 degrees over the farm's sheds: tractor and mixer from the top for a minute, or behind the
// very roof it had climbed over. A place now is so far to the side of straight behind, so much higher, and at most a little nearer; tried in that order, and good only if nothing
// hides the vehicle's middle or ends from there. One is chosen and kept; back behind it once there has been room for a while
const FCAM_RIG_SIDES = [0, 0.4, 0.8, 1.22], FCAM_RIG_TOP = 0.84, FCAM_RIG_NEAR = 0.87, FCAM_RIG_TRIES = 3;
const fcamRigHalf = () => { const R = fcamRig; return [(R.hi[0] - R.lo[0]) / 2, (R.hi[1] - R.lo[1]) / 2, (R.hi[2] - R.lo[2]) / 2]; };
// How far off, and how steeply down before any lift, for the box seen from so far to the side
function fcamRigNeed(side, lift, out = {}) {
  const [l, h, w] = fcamRigHalf(); fcamRigPlace(l, h, w, Math.max(FCAM_RIG.off, Math.abs(side)), fcamView.fov || camera.fov, camera.aspect, out);
  if (lift > 0.02) out.dist = fcamRigFar(out.dist, lift, side, out.pitch); return out;
}
// The places in their order; first: the side it is on already, or nearer to
function fcamRigPlaces(first) {
  const L = [], p = fcamRigNeed(0, 0).pitch, up = [0, ...FCAM_RIG_LIFTS].filter(l => p + l <= FCAM_RIG_TOP), top = FCAM_RIG_TOP - p; if (top - up[up.length - 1] > 0.08) up.push(top);
  for (const near of [1, FCAM_RIG_NEAR]) for (const a of FCAM_RIG_SIDES) for (const s of a ? [a * first, -a * first] : [0]) for (const lift of up) if (a || lift || near < 1) L.push({ side: s, lift, near });
  return fcamRig.bad && fcamRig.bad.length ? L.filter(c => !fcamRig.bad.some(b => Math.sign(b) === Math.sign(c.side) && Math.abs(c.side) >= Math.abs(b) - 0.01)) : L;
}
const fcamRigEnds = [[0, 0], [-0.92, 0.7], [-0.92, -0.7], [0.92, 0.7], [0.92, -0.7]], fcamRigO = { x: 0, y: 0, z: 0 }, fcamRigD = { x: 0, y: 0, z: 0 };
// What is there of that place: 1 all the way free, less the share there is; and how many of the five points of the vehicle are hidden from it
function fcamRigTry(S, behind, c) {
  const R = fcamRig, q = fcamRigNeed(c.side, c.lift), dist = q.dist * c.near, p = q.pitch + c.lift, a = behind + c.side, D = fcamRigD, O = fcamRigO, cp = Math.cos(p);
  D.x = Math.sin(a) * cp; D.y = Math.sin(p); D.z = Math.cos(a) * cp; const room = fcamCast(S, D, 0.1, dist + 1); c.room = Math.min(1, room / (dist + 0.6)); c.hid = 0; if (c.room < 1) return false;
  const px = S.x + D.x * dist, py = S.y + D.y * dist, pz = S.z + D.z * dist, [l, h, w] = fcamRigHalf(), t = R.root.rotation.y, co = Math.cos(t), si = Math.sin(t);
  for (const [u0, r0] of fcamRigEnds) { const u = u0 * l, r = r0 * w; O.x = S.x + co * u + si * r; O.y = S.y; O.z = S.z - si * u + co * r; const x = px - O.x, y = py - O.y, z = pz - O.z, L = Math.hypot(x, y, z); D.x = x / L; D.y = y / L; D.z = z / L; if (fcamCast(O, D, 0.3, L) < L - 0.3) c.hid++; }
  return c.hid < 2;   // (a post before one of them is nothing)
}
const fcamRigLow = { side: 0, lift: 0, near: 1 };
// How fast it goes round to the side (rad a second): no faster than the lens may go; and is it on its way there now?
const fcamRigPace = () => Math.min(0.9, 15 / Math.max(8, fcamRig.base || 8));
const fcamRigSwings = () => Boolean(fcamRig.root) && !fcamRig.indoors && fcamRig.swingT > 0;
const fcamRigWorth = c => c.room - c.hid * 0.1 - Math.abs(c.side) * 0.05;
// Can the lens get there, round the vehicle from where it is? (At the farm's hay shed the place at the side was free and something stood on the way to it: it waited there, half a turn short)
const fcamRigA = { x: 0, y: 0, z: 0 }, fcamRigB = { x: 0, y: 0, z: 0 };
function fcamRigWay(S, behind, c) {
  const V = fcamView, P = V.p; if (!V.on || !P) return true;
  const q = fcamRigNeed(c.side, c.lift), r1 = q.dist * c.near, p1 = q.pitch + c.lift, x = P.x - S.x, y = P.y - S.y, z = P.z - S.z, h = Math.hypot(x, z), r0 = Math.hypot(h, y); if (!(r0 > 1) || r0 > r1 * 2.5) return true;
  const a0 = Math.atan2(x, z), p0 = Math.atan2(y, h), d = fcamWrapAngle(behind + c.side - a0), n = Math.max(1, Math.ceil(Math.abs(d) / 0.35)), A = fcamRigA, B = fcamRigB; A.x = P.x; A.y = P.y; A.z = P.z;
  for (let i = 1; i <= n; i++) { const t = i / n, a = a0 + d * t, p = p0 + (p1 - p0) * t, r = r0 + (r1 - r0) * t, cp = Math.cos(p) * r; B.x = S.x + Math.sin(a) * cp; B.y = S.y + Math.sin(p) * r; B.z = S.z + Math.cos(a) * cp; if (!fcamClear(fcamCast, A, B)) return false; A.x = B.x; A.y = B.y; A.z = B.z; }
  return true;
}
function fcamRigTake(c) { const R = fcamRig, turn = Math.abs(c.side - (R.side || 0)); if (turn > 0.06) R.swingT = 0.8 + turn / (fcamRigPace() * (c.side ? 1 : 0.5)); R.sideTo = c.side; R.liftTo = c.lift; R.nearTo = c.near; R.shutT = R.backT = R.lowT = 0; }
function fcamRigLift(yaw, behind, dt) {
  const R = fcamRig; if (R.indoors) { R.sideTo = 0; R.nearTo = 1; fcamRigLiftIn(yaw, R.base * R.zoom, dt); return; }
  const S = fcamView.s;
  // (looking for one, a few a frame: none good all the way, the one with the most of it to be seen)
  if (R.pick) {
    const P = R.pick; for (let n = 0; n < FCAM_RIG_TRIES && P.at < P.list.length; n++) { const c = P.list[P.at++]; if (fcamRigTry(S, behind, c)) { if (fcamRigWay(S, behind, c)) { fcamRigTake(c); R.pick = null; return; } P.shut = P.shut || c; continue; } if (!P.best || fcamRigWorth(c) > fcamRigWorth(P.best) + 0.05) P.best = c; }
    if (P.at >= P.list.length) { fcamRigTake(P.shut || P.best); R.pick = null; R.wait = 1.5; } return;
  }
  R.wait = (R.wait || 0) - dt; R.liftAt = (R.liftAt || 0) - dt; if (R.liftAt > 0) return; R.liftAt = 0.15;
  // (behind it, low: now, and where it will be in a moment)
  const v = exploreCam.goalSpeed, moves = v && Math.hypot(v.x, v.z) > 0.3 || Math.abs(R.yawV) > 0.05, turn = Math.max(-FCAM_RIG_TURN_MOST, Math.min(FCAM_RIG_TURN_MOST, R.yawV * FCAM_RIG_AHEAD_S));
  const q = fcamRigNeed(0, 0), free = (o, a) => { const c = Math.cos(q.pitch), D = fcamRigD; D.x = Math.sin(a) * c; D.y = Math.sin(q.pitch); D.z = Math.cos(a) * c; return fcamCast(o, D, 0.1, q.dist + 1) > q.dist + 0.6; };
  // (its ends hidden from there though its middle is not, over a low shed: that only counts where it stands, and after a second. Past a tree by the road it stays as it is)
  const ends = !moves && fcamRigTry(S, behind, fcamRigLow) === false && fcamRigLow.room === 1; R.hidT = ends ? (R.hidT || 0) + 0.15 : 0;
  const low = !(R.hidT > (R.sideTo || R.liftTo ? 0 : 0.9)) && free(S, behind) && (!moves || free({ x: S.x + (v ? v.x : 0) * FCAM_RIG_AHEAD_S, y: S.y, z: S.z + (v ? v.z : 0) * FCAM_RIG_AHEAD_S }, behind + turn));
  const off = R.sideTo || R.liftTo || R.nearTo < 1;
  if (low) { R.shutT = 0; R.lowT = (R.lowT || 0) + 0.15; if (off && R.lowT > FCAM_RIG_DOWN_S) fcamRigTake({ side: 0, lift: 0, near: 1 }); return; }
  R.lowT = 0;
  // (it stands somewhere on the way and does not come round: that side is given up, until it has driven on. It stood behind the farm's shed for good, half a turn short)
  if (R.badAt && Math.hypot(S.x - R.badAt.x, S.z - R.badAt.z) > 3) { R.bad = []; R.badAt = null; }
  const P = fcamView.p, late = R.sideTo && !moves && !(R.swingT > 0) && fcamView.on && P && Math.abs(fcamWrapAngle(behind + R.sideTo - Math.atan2(P.x - S.x, P.z - S.z))) > 0.3; R.lateT = late ? (R.lateT || 0) + 0.15 : 0;
  if (R.lateT > 1) { R.lateT = 0; (R.bad = R.bad || []).push(R.sideTo); R.badAt = { x: S.x, z: S.z }; R.pick = { list: fcamRigPlaces(-Math.sign(R.sideTo)), at: 0, best: null }; return; }
  if (off && fcamRigTry(S, behind, { side: R.sideTo, lift: R.liftTo, near: R.nearTo })) {
    R.shutT = 0; if (!R.sideTo && R.nearTo === 1) return;
    // (off to the side it looks whether a little higher would do straight behind)
    const up = fcamRigPlaces(1).find(c => !c.side && c.near === 1 && fcamRigTry(S, behind, c)); R.backT = up ? (R.backT || 0) + 0.15 : 0; if (up && R.backT > FCAM_RIG_DOWN_S) fcamRigTake(up); return;
  }
  R.shutT = (R.shutT || 0) + 0.15; if (R.shutT >= 0.3 && !(R.wait > 0)) R.pick = { list: fcamRigPlaces(Math.sign(R.sideTo || fcamWrapAngle(yaw - behind)) || 1), at: 0, best: null };
}
// (js/followcam.js: it is on its way up over what is behind it; till then it is not drawn in)
const fcamRigRises = () => Boolean(fcamRig.root) && ((fcamRig.liftTo || 0) - (fcamRig.lift || 0) > 0.06 || Math.abs((fcamRig.sideTo || 0) - (fcamRig.side || 0)) > 0.06);
// He has sat down: from where the lens is, first out until all of it is in the picture, and round behind it meanwhile, one move with a soft start and a soft end. By the springs it took
// 2 to 3 s, the vehicle rolled by then and was cut off
const fcamRigEase = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function fcamRigSetOff(g, behind) {
  const R = fcamRig, V = fcamView, c = exploreCam.cur; if (!V.on || !c) return;
  const T = c.target, x = V.p.x - T.x, y = V.p.y - T.y, z = V.p.z - T.z, h = Math.hypot(x, z), d = Math.hypot(h, y); if (!(d > 0.5) || d > 60) return;
  const yaw = h > 0.2 ? Math.atan2(x, z) : g.yaw, turn = fcamWrapAngle(behind - yaw);
  R.go = { t: 0, s: Math.max(FCAM_RIG.go[0], Math.min(FCAM_RIG.go[1], Math.abs(turn) / FCAM_RIG.goTurn)), yaw, turn, pitch: Math.atan2(y, h), dist: d, x: T.x - g.target.x, y: T.y - g.target.y, z: T.z - g.target.z };
}
// (beside a house: up first, over it, before it is far out. It went out into the wall, was drawn in to 6 u and let out again to 26: the mixer beside the museum)
const fcamRigGoUp = (G, k) => fcamRigEase(G.lift ? k / G.out / 0.6 : k);
// How high it has to be behind there to stand back all the way from the very first: 0, or one of FCAM_RIG_LIFTS (none free: the one with clearly the most room)
function fcamRigLiftFor(mid, behind, pitch, dist) {
  if (!fcamRig.indoors) { const low = { side: 0, lift: 0, near: 1 }; fcamRigTry(mid, behind, low); if (low.room === 1) return low; let best = low; for (const c of fcamRigPlaces(Math.sign(fcamWrapAngle(exploreCam.cur.yaw - behind)) || 1)) { if (fcamRigTry(mid, behind, c)) return c; if (fcamRigWorth(c) > fcamRigWorth(best) + 0.05) best = c; } return best; }
  const room = l => { const p = pitch + l, c = Math.cos(p); return fcamCast(mid, { x: Math.sin(behind) * c, y: Math.sin(p), z: Math.cos(behind) * c }, 0.1, dist + 1); }, at = lift => ({ side: 0, lift, near: 1 });
  let up = 0, most = 0; for (const l of [0, ...FCAM_RIG_LIFTS]) { if (l > FCAM_RIG_IN_LIFT) break; const r = room(l); if (r > dist + 0.6) return at(l); if (r > most + 0.1 * dist) { most = r; up = l; } } return at(up);
}
// How far off for the box seen from so much higher up
function fcamRigFar(dist, lift, side = fcamRig.side || 0, pitch = fcamRig.pitch) {
  const R = fcamRig, th = Math.tan((fcamView.fov || camera.fov) * Math.PI / 360) * (R.indoors ? FCAM_RIG.inRoom : FCAM_RIG.room);
  return Math.min(FCAM_RIG.most, Math.max(dist, fcamRigDist((R.hi[0] - R.lo[0]) / 2, (R.hi[1] - R.lo[1]) / 2, (R.hi[2] - R.lo[2]) / 2, pitch + lift, R.indoors ? FCAM_RIG.inOff : Math.max(FCAM_RIG.off, Math.abs(side)), th, th * camera.aspect)));
}
// The time that move needs, so that the lens is never faster than FCAM_RIG.goTop: by its way, out and round, not by the turn alone (a long rig entered from nearly behind took the
// short time for a turn of nothing and the long way out: 1.2 units a frame)
function fcamRigGoTime(G, turn, dist, pitch) {
  const N = 40, p = k => { const u = fcamRigEase(k / N), o = fcamRigEase(k / N / G.out), d = G.dist + (dist - G.dist) * o, a = G.yaw + turn * u, q = G.pitch + (pitch - G.pitch) * fcamRigGoUp(G, k / N), c = Math.cos(q) * d; return [G.x * (1 - o) + Math.sin(a) * c, G.y * (1 - o) + Math.sin(q) * d, G.z * (1 - o) + Math.cos(a) * c]; };
  // (the very longest: more of the move for the way out, rather than faster)
  for (G.out = FCAM_RIG.goOut; ; G.out += 0.05) {
    let most = 0, was = p(0); for (let k = 1; k <= N; k++) { const at = p(k); most = Math.max(most, Math.hypot(at[0] - was[0], at[1] - was[1], at[2] - was[2])); was = at; }
    const s = most * N / FCAM_RIG.goTop; if (s <= FCAM_RIG.goMost || G.out >= 0.8) return Math.min(FCAM_RIG.goMost, s);
  }
}
function fcamRigGoing(g, behind, q, dt) {
  const R = fcamRig, G = R.go, c = exploreCam.cur;
  // (a long rig is seen from further off: the same second for twice the way, and with a pickup on the chain the lens shot off at 50 units a second)
  if (!G.far) { G.far = Math.max(1, Math.min(2, 1 + (fcamRigPlace((R.hi[0] - R.lo[0]) / 2, (R.hi[1] - R.lo[1]) / 2, (R.hi[2] - R.lo[2]) / 2, FCAM_RIG.off, fcamView.fov || camera.fov, camera.aspect, fcamRigWant).dist - 19.5) / 7.5)); G.s *= G.far;
    R.pitch = fcamRigWant.pitch; const at = fcamRigLiftFor(g.target, behind, fcamRigWant.pitch, fcamRigWant.dist); G.lift = at.lift; G.side = at.side; G.near = at.near; behind += G.side; if (G.side) { G.turn = fcamWrapAngle(behind - G.yaw); fcamRigNeed(G.side, 0, fcamRigWant); R.pitch = fcamRigWant.pitch; G.s = Math.max(G.s, Math.min(FCAM_RIG.go[1], Math.abs(G.turn) / FCAM_RIG.goTurn) * G.far); }
    G.s = Math.max(G.s, fcamRigGoTime(G, fcamWrapAngle(behind - G.yaw), G.lift ? fcamRigFar(fcamRigWant.dist, G.lift, G.side) : fcamRigWant.dist, fcamRigWant.pitch + G.lift)); } else behind += G.side || 0;
  const mid = { x: g.target.x, y: g.target.y, z: g.target.z }, t0 = G.t, was = G.at; let on = dt, at = null;
  // (a towed car swung round as the wrecker turned off: planned at 19 units a second, the lens went at 28)
  for (let n = 0; n < 6; n++) { G.t = t0 + on; at = fcamRigGoAt(G, behind, mid); if (!was) break; const l = Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z), most = FCAM_RIG.goCap * dt; if (l <= most * 1.01) break; on *= Math.max(0.3, most / l); }
  G.at = { x: at.x, y: at.y, z: at.z }; G.turn = at.turn; R.off = at.off; R.yawV = 0; R.base = at.dist; R.pitch = at.low; R.lift = at.lift; R.liftTo = G.lift; R.side = R.sideTo = G.side || 0; R.near = R.nearTo = G.near || 1; R.lowT = R.shutT = R.backT = 0; R.pick = null;
  g.target.x = at.tx; g.target.y = at.ty; g.target.z = at.tz;
  g.yaw = c.yaw = at.yaw; g.pitch = c.pitch = at.pitch; g.dist = c.dist = R.wrote = R.base; c.target.copy(g.target); if (exploreCam.goalWas) exploreCam.goalWas.copy(g.target);
  if (G.t >= G.s) R.go = null;
}
// Where the lens and what it looks at are at G.t of that move, round the middle as it is now
function fcamRigGoAt(G, behind, mid) {
  const R = fcamRig, u = fcamRigEase(G.t / G.s), o = fcamRigEase(G.t / (G.s * G.out));
  // (the way round it began with is kept, also when it turns off meanwhile)
  let turn = fcamWrapAngle(behind - G.yaw); if (Math.abs(turn - G.turn) > Math.PI) turn += Math.sign(G.turn - turn) * Math.PI * 2;
  const yaw = G.yaw + turn * u, off = Math.max(FCAM_RIG.off, Math.abs(turn) * (1 - u), Math.abs(G.side || 0));
  const p = fcamRigPlace((R.hi[0] - R.lo[0]) / 2, (R.hi[1] - R.lo[1]) / 2, (R.hi[2] - R.lo[2]) / 2, off, fcamView.fov || camera.fov, camera.aspect, fcamRigWant);
  const v = fcamRigGoUp(G, G.t / G.s); if (G.lift) { R.pitch = p.pitch; p.dist = fcamRigFar(p.dist, G.lift, G.side); } if (G.near) p.dist *= G.near;
  const dist = G.dist + (p.dist - G.dist) * o, pitch = G.pitch + (p.pitch + (G.lift || 0) - G.pitch) * v, tx = mid.x + G.x * (1 - o), ty = mid.y + G.y * (1 - o), tz = mid.z + G.z * (1 - o), c = Math.cos(pitch) * dist;
  return { turn, yaw, off, dist, pitch, lift: (G.lift || 0) * v, low: pitch - (G.lift || 0) * v, tx, ty, tz, x: tx + Math.sin(yaw) * c, y: ty + Math.sin(pitch) * dist, z: tz + Math.cos(yaw) * c };
}
// (js/explore.js, after its spring: how far what it looks at may be off the middle)
function fcamRigHold(t, goal, v, speed) {
  const R = fcamRig, x = t.x - goal.x, z = t.z - goal.z, l = Math.hypot(x, z), most = R.base * FCAM_RIG.slack; if (!(l > most) || R.go) return;
  const k = most / l; t.x = goal.x + x * k; t.z = goal.z + z * k; v.x = speed.x; v.z = speed.z;
}
const fcamRigWant = {};
// The goal of the view (js/explore.js exploreCameraUpdate), each frame he is carried
function fcamRigGoal(g, dt) {
  const R = fcamRig, now = Date.now(), since = now - fcamState.lastUserOrbitAt, mine = since < FCAM_ORBIT_MS + 500 || Boolean(exploreCam.drag && exploreCam.drag.moved);
  fcamRigMid(g.target);
  const behind = R.root.rotation.y - Math.PI / 2;
  // (round to the side no faster than the lens may go, and back at half that)
  { const to = (R.sideTo || 0) - (R.side || 0), most = fcamRigPace() * (R.sideTo ? 1 : 0.5) * dt; R.swingT = Math.max(0, (R.swingT || 0) - dt); if (!R.go) R.side = (R.side || 0) + Math.max(-most, Math.min(most, to)); }
  const d = fcamWrapAngle(behind + (R.side || 0) - g.yaw);
  if (mine) R.yawV = 0; else {
    // (a spring with no overshoot: a small correction at the wheel and back is over before the view has moved)
    const w = FCAM_RIG.swing; R.yawV += (d * w * w - 2 * w * R.yawV) * Math.min(dt, 0.05); R.yawV = Math.max(-FCAM_RIG.turn, Math.min(FCAM_RIG.turn, R.yawV)); g.yaw += R.yawV * dt;
  }
  const off = Math.max(R.indoors ? FCAM_RIG.inOff : FCAM_RIG.off, Math.abs(fcamWrapAngle(behind - g.yaw))); R.off = R.off ? R.off + (off - R.off) * fcamDamp(off > R.off ? 4 : 0.8, dt) : off;
  // the player's own zoom, as a share of the length it would have; it stays for this ride
  if (R.wrote !== null && since < 400 && Math.abs(g.dist - R.wrote) > 1e-4) R.zoom = Math.max(FCAM_ZOOM[0], Math.min(FCAM_ZOOM[1], g.dist / R.base));
  const q = fcamRigPlace((R.hi[0] - R.lo[0]) / 2, (R.hi[1] - R.lo[1]) / 2, (R.hi[2] - R.lo[2]) / 2, R.off, fcamView.fov || camera.fov, camera.aspect, fcamRigWant);
  // (up over a wall it sees more of its top: as far off as that takes)
  if (R.lift > 0.02) q.dist = fcamRigFar(q.dist, R.lift);
  if (!R.begun) { R.begun = true; if (!mine) fcamRigSetOff(g, behind); }
  if (R.go && mine) { R.go = null; R.base = g.dist; }
  if (R.go) { fcamRigGoing(g, behind, q, dt); return; }
  const k = fcamDamp(FCAM_RIG.pull, dt); R.near = (R.near || 1) + ((R.nearTo || 1) - (R.near || 1)) * fcamDamp(2, dt);
  R.base += (q.dist * R.near - R.base) * k; R.pitch += (q.pitch - R.pitch) * k;
  if (!mine) fcamRigLift(g.yaw, behind, dt); R.lift = (R.lift || 0) + ((R.liftTo || 0) - (R.lift || 0)) * fcamDamp((R.liftTo || 0) > (R.lift || 0) ? 3 : 1.2, dt);
  if (!mine) g.pitch += (R.pitch + R.lift - g.pitch) * fcamDamp(3, dt);
  g.dist = R.wrote = R.base * R.zoom;
}
// (from js/followcam.js: is it the vehicle, or what hangs on it?)
function fcamRigOwns(o) { const L = fcamRig.roots; if (!fcamRig.root) return false; for (let p = o; p; p = p.parent) if (L.includes(p)) return true; return false; }
// What of it has to be seen past the things before it: its middle, its tail, its nose and its sides
const fcamRigDots = [0, 1, 2, 3, 4].map(() => ({ x: 0, y: 0, z: 0, near: 0.3 }));
function fcamRigSpots() {
  const R = fcamRig; if (!R.root) return [];
  const m = fcamRigMid(fcamRigHead), a = R.root.rotation.y, c = Math.cos(a), s = Math.sin(a), l = (R.hi[0] - R.lo[0]) * 0.36, w = (R.hi[2] - R.lo[2]) * 0.36, h = (R.hi[1] - R.lo[1]) * 0.2;
  [[0, 0, h], [-l, w, 0], [-l, -w, 0], [l, w, h], [l, -w, h]].forEach(([u, r, y], i) => { const q = fcamRigDots[i]; q.x = m.x + c * u + s * r; q.y = m.y + y; q.z = m.z - s * u + c * r; });
  return fcamRigDots;
}
