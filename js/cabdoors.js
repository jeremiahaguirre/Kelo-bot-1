// Kelo-bot-1 — js/cabdoors.js
// Loaded after js/boarding.js. Cab doors by his hand (Jeremiah: he does everything himself, nothing moves by itself). A door turned as
// he came up to it (js/boarding.js boardFrame). Now it only turns while his palm is on its handle or its pull:
//   in:  he stands behind the door's free edge, takes the handle, goes round with it, steps into the doorway, takes the pull inside, and
//        draws the door shut after him as he sits down;
//   out: he pushes it open by the pull, gets out, goes round its edge and walks it shut by the handle.
// It is a part of the climb (js/kelo-cab.js): the climb's clip stands still while he is at the door on his feet.
// Metres in the model's frame. out, in: where his palm goes on the shut door; open: how far it opens (rad); perch: worked from a step, step: how high that is (keloDoorPerch); len: from its hinge to its edge;
// way: where he stands with the door that far open [rad, x, z]; via: round its edge; s: which hand (r: the driver's left); rail: from where to where his hand slides along
// the pull inside; first: how far he opens it before he moves out; push: hinged in front, but pushed out the last of its way all the same (the helicopter's, onto its strut); back: hinged at the back (he turns to it from the hips, keloDoorTwist, shuts the last of it from the seat, and getting out pushes it the last of its way, KELO_DOOR.shove); rate: rad/s from the ground; brisk: up to where in the climb, and how much faster; at: in the doorway, where the climb itself starts and ends.
const KELO_DOORS = {
  pickup: { hinge: [0.98, -0.8], len: 1.21, out: [-0.09, 0.915, -0.87], in: [0.32, 0.80, -0.72], open: 1.1, way: [[0, -0.42, -1.25], [0.35, -0.23, -1.63], [0.75, 0.12, -1.98], [1.1, 0.45, -2.15]], via: [0.06, -1.98], at: [0.16, -1.42] },
  // the road trucks: the handle low on the door, worked from the ground; he goes up their steps with the open door on his one side and the grab bar in his other hand
  graintruck: { look: [-0.48, -0.4], hinge: [2.9, -1.12], len: 1.34, s: 'r', out: [1.7, 1.23, -1.14], in: [2.13, 2.05, -0.97], rail: [1.93, 2.33], open: 0.85, way: [[0, 1.549, -1.43], [0.35, 1.65, -1.872], [0.6, 1.847, -2.133], [0.85, 2.08, -2.371]], via: [1.62, -2.2], at: [1.78, -1.7] },
  dumptruck: { look: [-0.35, -0.25], hinge: [2.03, -1.15], len: 1.30, s: 'r', out: [0.87, 1.30, -1.17], in: [1.26, 2.08, -1.00], rail: [1.06, 1.46], open: 0.92, way: [[0, 0.61, -1.46], [0.35, 0.78, -1.92], [0.75, 1.11, -2.34], [0.92, 1.29, -2.46]], via: [0.84, -2.25], at: [1.12, -1.72] },
  excavator: { hinge: [-0.43, -1.13], y0: 0.73, len: 1.2, back: true, out: [0.695, 1.22, -1.18], in: [0.2, 1.58, -1.075], rail: [-0.18, 0.58], open: 0.8, first: 0.8, take: 0.3, leave: 0.9, turn: [0.72, 0.4], way: [[0, 0.971, -1.526], [0.5, 0.951, -1.88], [0.8, 0.656, -1.96]], via: [0.7, -1.88], at: [0.683, -1.83] },
  // the roller's cab is wide: from the seat he does not reach the door. He takes the rail (at his shoulder's height as he stands on the step) near its hinge,
  // stands by the seat till it is shut and sits down then; getting out he opens it from there. slow: the least of the climb's pace while the door comes after him; stop: where in the
  // climb he stands, in and out; last: how far open it may still be as he sits down; low: its lower edge; room: how near his shoulder his hand may be; rate: from the ground
  roller: { hinge: [-0.575, -0.712], len: 1.08, back: true, low: 0.97, slow: 0.5, stop: [0.7, 0.3], last: 0.001, room: 0.3, rate: 2.2, out: [0.43, 1.2, -0.762], in: [0.05, 1.76, -0.625], rail: [-0.42, 0.33], open: 1.3, first: 0, take: 0.3, leave: 0.92, turn: [0.8, 0.5], way: [[0, 0.735, -1.13], [0.5, 0.71, -1.42], [0.9, 0.36, -1.68], [1.3, 0.03, -1.85]], via: [0.15, -1.60], at: [0.12, -1.50] },
  // the tractor's handle is out of his reach from the ground: from its first step, his feet there, his hips by the door's free edge as it comes past
  tractor: { hinge: [-0.42, -0.722], len: 0.5, back: true, low: 1.51, slow: 0.5, stop: [0.608, 0.421], last: 0.001, room: 0.3, rate: 2.2, twist: 1.1, perch: [0.232, 0.744], step: 0.775, out: [0.02, 1.74, -0.784], in: [-0.2, 2.42, -0.682], rail: [-0.34, 0], open: 1.45, first: 0, take: 0.459, leave: 0.701, turn: [0.9, 0.6], way: [[0, 0.077, -1.103], [0.6, 0.157, -1.252], [0.9, 0.101, -1.24], [1.2, 0.028, -1.22], [1.45, -0.049, -1.125]] },
  // the big tractor and the combine: five steps that lean in, the door over them. From the third step, leaning in to the handle's low end and back as the door comes past him
  tractor4wd: { hinge: [-0.9, -0.842], len: 0.565, back: true, low: 2.155, slow: 0.5, stop: [0.72, 0.307], last: 0.001, room: 0.3, rate: 2.2, shove: 2.8, twist: 1.1, tuck: [0.53, 0, 0.8, 0.18], perch: [0.393, 0.6], step: 1.248, out: [-0.455, 2.42, -0.935], in: [-0.7, 3, -0.77], rail: [-0.75, -0.42], open: 1.6, first: 0, take: 0.6, leave: 0.55, turn: [0.9, 0.6], way: [[0, -0.5, -1.255], [0.5, -0.489, -1.42], [0.9, -0.52, -1.54], [1.6, -0.558, -1.54]] },
  combine: { hinge: [2.22, -0.862], len: 0.802, back: true, low: 2.32, slow: 0.5, stop: [0.72, 0.261], last: 0.001, room: 0.3, rate: 1.8, shove: 2.8, twist: 1.3, tuck: [0.53, 0, 0.8, 0.12], perch: [0.385, 0.606], step: 1.248, out: [2.87, 2.45, -0.955], in: [2.42, 3.2, -0.79], rail: [2.42, 2.9], open: 1.3, first: 0, take: 0.653, leave: 0.533, turn: [0.9, 0.6], way: [[0, 2.921, -1.289], [0.4, 2.907, -1.51], [0.75, 2.87, -1.66], [1, 2.8, -1.73], [1.3, 2.7, -1.66]] },
  // the dozer: he stands on its track, on the guard's tread plate, in front of the door's free edge, and turns to it as it swings out beside him (face: rad, shut and open)
  dozer: { hinge: [-1.576, -0.817], len: 1.18, back: true, low: 1.57, slow: 0.5, stop: [0.78, 0.30], last: 0.001, room: 0.3, rate: 1.4, shove: 2.8, twist: 1.1, tuck: [0.53, 0, 0.8, 0.12], perch: [0.355, 0.61], step: 1.747, face: [-0.4, -1.0], drop: 0.9, out: [-0.50, 2.65, -0.91], in: [-0.9, 2.6, -0.745], rail: [-1.1, -0.6], open: 0.7, first: 0, take: 0.42, leave: 0.55, turn: [0.9, 0.6], way: [[0, -0.04, -1.29], [0.3, -0.04, -1.36], [0.7, -0.34, -1.40]] },
  // the grader: hinged at the front, its free edge over the ladder. From the ladder's top step he draws it past him, goes in behind it and draws it shut by the rail inside (hand: it is the front one all the way)
  grader: { hinge: [0.05, -0.79], len: 0.95, low: 1.52, s: 'r', hand: 'r', slow: 0.5, stop: [0.842, 2], last: 0.001, room: 0.3, rate: 2.2, tuck: [0.53, 0, 0.8, 0.12], perch: [0.342, 0.617], step: 1.17, face: [0.3, 0.9], out: [-0.94, 2.16, -0.835], in: [-0.6, 2.243, -0.705], rail: [-0.76, -0.14], open: 0.95, first: 0, take: 0.45, leave: 0.55, way: [[0, -1.031, -1.2], [0.4, -1.06, -1.37], [0.95, -0.992, -1.444]] },
  // the high cabs: their doors come down over the top step, the handle on that part
  lowloader: { hinge: [1.95, -1.22], len: 1.34, s: 'r', out: [0.75, 1.33, -1.255], in: [1.18, 2.34, -1.07], rail: [0.98, 1.38], open: 0.96, way: [[0, 0.49, -1.55], [0.35, 0.67, -2.00], [0.75, 1.02, -2.43], [0.96, 1.21, -2.56]], via: [0.74, -2.33], at: [1.04, -1.80] },
  // the helicopter: his door is on its right (+z), hinged in front; from the ground, then over the skid
  helicopter: { hinge: [0.556, 0.585], len: 0.90, s: 'l', out: [-0.22, 0.94, 0.61], in: [0.30, 1.05, 0.505], rail: [0.2, 0.42], tuck: [0.6, 0.05, 0.75, 0.2], open: 1.35, push: true, shove: 2.8, brisk: [0.38, 2.2], way: [[0, -0.45, 1.10], [0.4, -0.35, 1.42], [0.8, -0.10, 1.72], [1.35, 0.34, 1.88]], via: [-0.14, 1.9], at: [-0.03, 1.45] },
  wrecker: { hinge: [2.9, -1.22], len: 1.43, s: 'r', out: [1.56, 1.34, -1.275], in: [1.95, 2.34, -1.07], rail: [1.68, 2.15], open: 0.7, first: 0, way: [[0, 1.20, -1.55], [0.35, 1.46, -2.08], [0.7, 1.80, -2.50]], via: [1.42, -2.24], at: [1.55, -1.80] }
};
KELO_DOORS.mixer = KELO_DOORS.dumptruck;   // (the same cab)
// (little room beside it, the Workshop's roller curtain, a fuel pump: a door 0.85 rad open, and he nearer to it all the way, keloDoorRoom)
KELO_DOORS.pickup.tight = { ...KELO_DOORS.pickup, open: 0.85, way: [[0, -0.42, -1.25], [0.35, -0.23, -1.60], [0.85, 0.02, -1.87]], via: [-0.02, -1.86], at: [0.12, -1.32] };
const KELO_DOOR = { near: 0.03 * 1.6, arm: 0.43 * 1.6, rate: 2.3, round: 1.1, walk: 1.4 * 1.6, reachS: 0.32, late: 2500, foot: 0.13 * 1.6, stepS: 0.24, letS: 0.3, shove: 2.4, deck: 0.25 * 1.6, soon: 0.06, nearer: 0.08 * 1.6 };
const KELO_DOOR_OFF = 0.35;   // units he steps clear of it, the door shut
const KELO_DOOR_FAR = { aurora_borealis: 0.55, okanagan_pine: 0.9, autumn_maple: 0.35, aegis: 0.35 };   // units further from the machine than the handle asks for: where he comes to it and where he is when he has shut it
const KELO_DOOR_TUCK = [0, 0, 0];   // (his hand close by his chest as he goes round the door's edge)
let keloDoor = null;   // { m, K, D, dir, part: 'walk' | 'climb' | 'done', ... }
// Where he looks as he walks round the open door and shuts it from the ground: [aside, + away from the hand on it; up is under 0], rad: js/kelo-ik.js. A door may have its own (`look`)
const KELO_DOOR_LOOK = [0, -0.25], _kdLook = { x: 0, y: 0 };
function keloDoorLook() {
  const S = keloDoor; if (!S || S.dir !== 'out' || S.part !== 'walk') return null;
  const L = S.K.look || KELO_DOOR_LOOK; _kdLook.y = (S.s === 'l' ? -1 : 1) * L[0]; _kdLook.x = L[1]; return _kdLook;
}
const _kdA = new THREE.Vector3(), _kdB = new THREE.Vector3(), _kdC = new THREE.Vector3(), _kdS = new THREE.Vector3(), _kdH = new THREE.Vector3();
// Whether there is room to open it all the way and go round it, where the vehicle stands: asked once a place
function keloDoorRoom(m, K) {
      const P = m.position, y = m.rotation.y, R = m.userData.doorRoom; if (keloDoor && keloDoor.m === m) return keloDoor.K; if (R && ((state.riding && vehicleMeshes[state.riding] === m) || (Math.abs(R.x - P.x) + Math.abs(R.z - P.z) < 0.05 && Math.abs(R.y - y) < 0.02))) return R.full ? K : K.tight;
      const D = m.userData.door, U = keloDoorU(D), v = new THREE.Vector3(), box = new THREE.Box3(), way = K.way, spots = [way[way.length - 1].slice(1), way[way.length - 2].slice(1), K.via]; let full = true;
      const at = ([x, z]) => D.parent.localToWorld(v.set(D.position.x + (x - K.hinge[0]) * U, D.position.y, D.position.z + (z - K.hinge[1]) * U));
      m.updateWorldMatrix(true, false); D.parent.updateWorldMatrix(true, false); for (const s of spots) {
        at(s); if (typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function' && worldObstacles.some(o => (o.hw !== undefined || o.r > 0) && Math.abs((o.x || 0) - v.x) < 60 && Math.abs((o.z || 0) - v.z) < 60 && obstacleProbe(o, v.x, v.z).d < 0.6)) full = false;
        if (full && typeof WS_DOOR_LIST !== 'undefined') for (const d of WS_DOOR_LIST) if (d.kind === 'roll' && d.part && d.part.parent) { box.setFromObject(d.part); if (v.x > box.min.x - 0.6 && v.x < box.max.x + 0.6 && v.z > box.min.z - 0.6 && v.z < box.max.z + 0.6) full = false; }   // (shut or open: it comes down behind him)
        if (!full) break;
      }
      if (full && typeof hallLift2Near === 'function' && hallLift2Near(P.x, P.z)) full = false;   // (on the two-post lift: its post stands before the door's edge)
      m.userData.doorRoom = { x: P.x, z: P.z, y, full }; return full ? K : K.tight;
    }
function keloDoorOf(m) {
      const D = m && m.userData && m.userData.door, C = D && typeof keloCabOf === 'function' ? keloCabOf(m) : null; if (!C || !D.parent) return null;
      const K = KELO_DOORS[String(C.model.userData.cabDrawn || C.model.userData.glbModel || m.userData.glbModel || '').replace(/^.*\/|\.glb$/g, '')] || null;
      // (on a trailer's deck there is no ground beside its door to work it from: he went 12.5 cm through it, half open. There it turns as before)
      if (K && K.tight && typeof state !== 'undefined' && typeof vehicleMeshes !== 'undefined') return keloDoorRoom(m, K);
      return K && K.back && typeof getIslandGroundHeight === 'function' && m.position.y - getIslandGroundHeight(m.position.x, m.position.z) > KELO_DOOR.deck ? null : K;
    }
// (keloDoorAlong: which way along x from its hinge to its edge, hinged in front -1; keloDoorSide: 1 on the vehicle's left, -z, -1 on its right, the helicopter's; keloDoorWay: which way round it opens)
const keloDoorAlong = m => (m.userData.doorHinge === 'front' ? -1 : 1), keloDoorSide = m => (m.userData.door.position.z > 0 ? -1 : 1), keloDoorWay = m => keloDoorAlong(m) * keloDoorSide(m);
// A metre in the frame the door hangs in: 1.6 in a drawn model's, 1 in a file's own (the mixer's)
const _kdU = new THREE.Vector3(), keloDoorU = D => 1.6 / (D.parent.getWorldScale(_kdU).x || 1);
// A mark on the door in the world, the door turned by a (rad, how far open)
function keloDoorPoint(m, K, p, a, out) {
      const D = m.userData.door, U = keloDoorU(D), t = a * keloDoorWay(m), x = (p[0] - K.hinge[0]) * U, z = (p[2] - K.hinge[1]) * U;
      return D.parent.localToWorld(out.set(D.position.x + x * Math.cos(t) + z * Math.sin(t), D.position.y + (p[1] - (K.y0 || 0)) * U, D.position.z - x * Math.sin(t) + z * Math.cos(t)));
    }
// The door he is at keeps its own measures till he is done with it, whatever happens to the machine meanwhile (BUG-817: one that came up off the ground in the middle of
// his climb had none any more, every frame broke off there, and he stood for the rest of the day). Everything asked during a climb asks this; keloDoorOf is for before it
const keloDoorNow = m => (keloDoor && keloDoor.m === m ? keloDoor.K : keloDoorOf(m));
const keloDoorStand = (m, x, z, out) => { const D = m.userData.door, U = keloDoorU(D), K = keloDoorNow(m); return D.parent.localToWorld(out.set(D.position.x + (x - K.hinge[0]) * U, D.position.y - (K.y0 || 0) * U, D.position.z + (z - K.hinge[1]) * U)); };
function keloDoorWayAt(K, a) {
      const w = K.way; let i = 0; while (i < w.length - 2 && a > w[i + 1][0]) i++;
      const k = Math.max(0, Math.min(1, (a - w[i][0]) / (w[i + 1][0] - w[i][0]))); return [w[i][1] + (w[i + 1][1] - w[i][1]) * k, w[i][2] + (w[i + 1][2] - w[i][2]) * k];
    }
// Where he stands at it with it a open: nearer to it where the ground lies lower and the handle is higher for him (beside a farm lane he did not reach it)
function keloDoorWayFit(S, t) {
      const w = keloDoorWayAt(S.K, t); if (!S.up) return w; const h = keloDoorPoint(S.m, S.K, S.K.out, t, _kdA), p = keloDoorStand(S.m, w[0], w[1], _kdB), up = (h.y - S.y) / 1.6 - 1.04, r = Math.sqrt(Math.max(0.01, 0.44 * 0.44 - up * up)) + 0.06, d = Math.hypot(p.x - h.x, p.z - h.z) / 1.6, f = Math.max(0.6, Math.min(1, r / d));
      p.x = h.x + (p.x - h.x) * f; p.z = h.z + (p.z - h.z) * f; S.D.parent.worldToLocal(p); const U = keloDoorU(S.D); return [(p.x - S.D.position.x) / U + S.K.hinge[0], (p.z - S.D.position.z) / U + S.K.hinge[1]];
    }
// Where a palm may be on it, for the checker (scripts/solid-page.js): the handle and the pull, as the door is turned now
function boardHandles(m) { const K = keloDoorNow(m); if (!K) return []; const a = Math.abs(m.userData.door.rotation.y); return [K.out, K.in, ...(K.rail ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => i / 12).map(k => [K.rail[0] + (K.rail[1] - K.rail[0]) * k, K.in[1], K.in[2]]) : [])].map(p => keloDoorPoint(m, K, p, a, new THREE.Vector3())); }
// The least it has to be open not to touch him (rad): legs, hips and shoulders as last drawn, round the hinge (low: its lower edge; a foot on the step under it is not in its way)
function keloDoorClear(m, K) {
      let a = 0; const D = m.userData.door, U = keloDoorU(D), arm = K.slow ? 0.18 + 0.08 * Math.max(0, Math.min(1, (Math.abs(D.rotation.y) - 0.3) / 0.3)) : K.rail ? 0.26 : 0.12;   // (nearly shut, his bent arm is beside him, not between)
      for (const [o, r] of [[keloLeftFoot, 0.2], [keloRightFoot, 0.2], [keloLeftKnee, 0.18], [keloRightKnee, 0.18], [keloBody, 0.21], [keloLeftArm, arm], [keloRightArm, arm], ...(K.s ? [[keloLeftElbow, 0.1], [keloRightElbow, 0.1]] : [])]) {
        const p = D.parent.worldToLocal(_kdA.setFromMatrixPosition(o.matrixWorld)), x = (D.position.x - p.x) / U * -keloDoorAlong(m), z = (D.position.z - p.z) / U * keloDoorSide(m), d = Math.hypot(x, z);
        if (d > K.len + r || d < 0.05 || (K.low && (p.y - D.position.y) / U + (K.y0 || 0) < K.low - r)) continue; const f = Math.atan2(z, x); if (f > -0.5) a = Math.max(a, f + Math.asin(Math.min(1, r / d)));
      }
      return a;
    }
const keloDoorPalm = (s, out) => { const h = s === 'l' ? keloLeftHand : keloRightHand, e = s === 'l' ? keloLeftElbow : keloRightElbow; out.setFromMatrixPosition(h.matrixWorld); return out.add(_kdC.setFromMatrixPosition(e.matrixWorld).sub(out).negate().normalize().multiplyScalar(KELO_PALM)); };
// The door goes toward a (rad), at most at KELO_DOOR.rate, and only with his palm on p. After KELO_DOOR.late without his hand there he would stand at it for good: then it goes, and the log says so
function keloDoorTurn(S, p, a, dt) {
      const D = S.D, was = Math.abs(D.rotation.y); if (Math.abs(a - was) < 1e-4) return;
      if (keloDoorPalm(S.s, _kdB).distanceTo(keloDoorPoint(S.m, S.K, p, was, _kdA)) > KELO_DOOR.near * (p === S.K.out || S.K.tuck ? 1.45 : 1)) { S.off = (S.off || 0) + dt * 1000; if (S.part === 'walk' && p === S.K.out) S.nearer = Math.min(KELO_DOOR.nearer, (S.nearer || 0) + 0.5 * dt); if (S.off < KELO_DOOR.late) return; if (!S.free) { S.free = true; boardNote('door by itself', S.v); } } else S.off = 0;
      const now = was + Math.sign(a - was) * Math.min(Math.abs(a - was), (p === S.K.out ? S.K.rate || (S.up ? 1.35 : KELO_DOOR.round) : KELO_DOOR.rate) * dt); D.rotation.y = now * keloDoorWay(S.m); D.updateMatrixWorld(true);
      if (was <= 0.05 && now > 0.05) boardNote('door open', S.v); if (was > 0.05 && now <= 0.05) boardNote('door shut', S.v);
    }
const keloDoorAt = S => Math.abs(S.D.rotation.y);
// His hand: over to a mark in reachS seconds from where it is, then on it
function keloDoorHand(S, p, dt) { if (S.on !== p) { S.on = p; S.handT = 0; S.from = keloGroup.worldToLocal(keloDoorPalm(S.s, new THREE.Vector3())); S.arc = {}; } S.handT += dt; }
function keloDoorHandAt(S, out) {
      if (!S.on) return null; if (S.on === KELO_DOOR_TUCK) keloGroup.localToWorld(_kdH.set((S.s === 'l' ? -1 : 1) * 0.16 * 1.6, 0.86 * 1.6, 0.2 * 1.6)); else keloDoorPoint(S.m, S.K, S.on, keloDoorAt(S), _kdH); const k = Math.min(1, S.handT / KELO_DOOR.reachS);
      return k >= 1 ? out.copy(_kdH) : keloCabHandWay(S.from, _kdH, k, out, S.arc);
    }
const keloDoorHeld = S => S.on && S.handT >= KELO_DOOR.reachS;
// On his feet beside it: toward a point, his front so that the hand's shoulder is toward the handle
function keloDoorGo(S, x, z, yaw, dt, y) {
      keloDoorStand(S.m, x, z, _kdS);
      if (S.nearer && S.on === S.K.out) { const h = keloDoorPoint(S.m, S.K, S.K.out, keloDoorAt(S), _kdA), hx = h.x - _kdS.x, hz = h.z - _kdS.z, q = S.nearer / Math.max(0.1, Math.hypot(hx, hz)); _kdS.x += hx * q; _kdS.z += hz * q; }   // (his palm 5 cm short of the handle, a big skin's arm: he comes that much nearer. He stood at the door 2.5 s, till it went by itself)
      const dx = _kdS.x - S.x, dz = _kdS.z - S.z, d = Math.hypot(dx, dz), k = Math.min(1, (S.up ? 1.75 * 1.6 : KELO_DOOR.walk) * dt / Math.max(1e-6, d));
      S.vx = d > 1e-4 ? dx * k / dt : 0; S.vz = d > 1e-4 ? dz * k / dt : 0; S.x += dx * k; S.z += dz * k; S.y = y;
      const t = Math.atan2(Math.sin(yaw - S.yaw), Math.cos(yaw - S.yaw)); S.yaw += Math.sign(t) * Math.min(Math.abs(t), 4.5 * dt);
      return d * (1 - k);
    }
// (the ground under him: the climb's own way has him at the height it begins from, 45 cm under a farm lane)
const keloDoorFloor = S => getIslandGroundHeight(S.x, S.z) + S.dy;
const keloDoorFace = (S, p) => { keloDoorPoint(S.m, S.K, p, keloDoorAt(S), _kdA); return Math.atan2(_kdA.x - S.x, _kdA.z - S.z) + (S.s === 'r' ? -0.95 : 0.95); };   // (his shoulder to it: at 0.55 a Dragon's snout was 17 cm in the door he shut)
// His feet meanwhile: one at a time, to where his hips will be
function keloDoorFeet(S, dt) {
      const F = S.feet, hx = Math.abs(keloLeftLeg.position.x), at = (sd, t) => { const k = sd === 'L' ? -hx : hx; return _kdA.set(S.x + S.vx * t + k * Math.cos(S.yaw), S.y + KELO_IK.ankle, S.z + S.vz * t - k * Math.sin(S.yaw)); };
      if (F.go) { const g = F.go; g.t = Math.min(1, g.t + dt / KELO_DOOR.stepS); at(g.sd, 0.12); const e = smoothstep(g.t), f = F[g.sd]; f.copy(g.a).lerp(_kdA, e); f.y += 0.09 * Math.sin(Math.PI * g.t); if (g.t >= 1) { F.last = g.sd; F.go = null; } return; }
      const off = sd => { const w = at(sd, 0); return Math.hypot(w.x - F[sd].x, w.z - F[sd].z); }, l = off('L'), r = off('R'), sd = Math.abs(l - r) < 0.02 ? (F.last === 'L' ? 'R' : 'L') : l > r ? 'L' : 'R';
      if (Math.max(l, r) > (S.vx || S.vz ? KELO_DOOR.foot * 0.5 : KELO_DOOR.foot)) F.go = { sd, t: 0, a: F[sd].clone() };
    }
function keloDoorFeetFrom(w) { return { L: w.L.clone(), R: w.R.clone(), last: 'L', go: null }; }
const keloDoorShownFeet = () => ({ L: new THREE.Vector3().setFromMatrixPosition(keloLeftFoot.matrixWorld), R: new THREE.Vector3().setFromMatrixPosition(keloRightFoot.matrixWorld) });
function keloDoorStart(v, m, dir) {
      const K = keloDoorOf(m), C = keloCabOf(m); if (!K) return null; if (K.perch) return { v, m, K, C, D: m.userData.door, dir, s: K.hand || (dir === 'in' ? 'l' : 'r'), up: true, in: K.in.slice(), yaw: 0, vx: 0, vz: 0, step: 0, part: 'climb', on: null, t: 0 }; const P = keloClip.last && dir === 'in' ? keloClip.last : keloGroup.position;
      const S = { v, m, K, C, D: m.userData.door, dir, s: K.back ? (dir === 'in' ? 'l' : 'r') : K.s || C.door, up: C.steps.length > 0, x: P.x, z: P.z, y: P.y, in: K.rail ? K.in.slice() : K.in, yaw: keloClip.lastRot && dir === 'in' ? keloClip.lastRot.y : keloGroup.rotation.y, vx: 0, vz: 0, dy: 0, step: 0, part: dir === 'in' ? 'walk' : 'climb', on: null, t: 0 };
      if (dir === 'in') { S.dy = S.y - getIslandGroundHeight(S.x, S.z); if (Math.abs(S.dy) > 0.15) S.dy = 0;
        const off = () => { keloDoorStand(m, K.way[0][1], K.way[0][2], _kdS); return Math.hypot(_kdS.x - S.x, _kdS.z - S.z) > 1.5 * 1.6; };
        if (off()) { m.updateWorldMatrix(true, true); if (off()) return null; } S.feet = keloDoorFeetFrom(keloDoorShownFeet()); }
      return S;
    }
// The door follows him while he climbs: toward shut (in) or open (out), as far as his arm has the pull and the door has him clear
function keloDoorFollow(S, goal, dt) {
      const shoulder = (S.s === 'l' ? keloLeftArm : keloRightArm).getWorldPosition(_kdS);
      if (S.K.rail) {   // (his hand slides along the pull to where it is nearest his shoulder)
        const w = S.D.parent.worldToLocal(_kdH.copy(shoulder)), t = keloDoorAt(S), H = S.K.hinge, U = keloDoorU(S.D), c = H[0] + (w.x - S.D.position.x) / U * Math.cos(t) + keloDoorWay(S.m) * -1 * (w.z - S.D.position.z) / U * Math.sin(t), q = Math.hypot(((w.x - S.D.position.x) * Math.sin(t) * -keloDoorWay(S.m) - (w.z - S.D.position.z) * Math.cos(t)) / U, S.in[1] - (S.K.y0 || 0) - w.y / U),
          x = Math.max(S.K.rail[0], Math.min(S.K.rail[1], c + keloDoorAlong(S.m) * (S.K.slow && S.s === 'l' && S.dir === 'in' ? -1 : 1) * (q < (S.K.room || 0.3) ? Math.sqrt((S.K.room || 0.3) ** 2 - q * q) : 0))), d = x - S.in[0];   // (never so near that his arm has no room)
        S.in[0] += S.on ? Math.sign(d) * Math.min(Math.abs(d), 0.9 * dt) : d;
      }
      const arm = KELO_DOOR.arm * (S.up && !goal ? 0.92 : 1), far = a => keloDoorPoint(S.m, S.K, S.in, a, _kdA).distanceTo(shoulder), now = keloDoorAt(S), least = S.sat > 0.3 ? 0 : Math.min(S.K.open, keloDoorClear(S.m, S.K));
      S.least = least; S.far = far(now);
      if (S.K.back) { const s = goal ? (S.u > S.K.turn[1] ? 'l' : 'r') : S.u > S.K.turn[0] ? 'r' : 'l'; if (s !== S.s) { S.s = s; S.on = null; S.off = 0; } }   // (he changes hands)
      if (goal && S.shove === undefined && (S.K.push || (S.K.back && S.s === 'r')) && keloDoorHeld(S) && now > (S.K.slow ? Math.min(0.25, S.K.open - 0.6) : 0.25) && keloDoorStuck(S, now, dt) && (!S.K.slow || now > S.K.open - 0.6 || S.stuck > 0.3)) { S.shove = S.K.shove || KELO_DOOR.shove; S.on = null; }   // (as far as his arm goes, then a push: it swings on by itself, onto its strut, a fifth of a second. A slow door too when it has stood still: his palm 3 cm off it half open, he stood 2 s and then went out through it, his head 26 cm in it)
      if (S.shove !== undefined) { if (now < S.K.open - 1e-4) { S.shove = Math.max(1, S.shove - 2 * dt); S.D.rotation.y = Math.min(S.K.open, now + S.shove * dt) * keloDoorWay(S.m); S.D.updateMatrixWorld(true); } S.off = 0; return; }
      if (S.up && (goal ? S.u > (S.K.leave || 0.5) : S.u < (S.K.take || 0.6))) { S.on = null; return; }   // (on the steps the door stands open beside him, his other hand on the grab bar)
      if (!S.on && far(now) < KELO_DOOR.arm * 1.08) keloDoorHand(S, S.in, 0); if (S.on) keloDoorHand(S, S.in, dt); if (!keloDoorHeld(S)) { if (!S.on) { S.off = (S.off || 0) + dt * 1000; if (S.off > KELO_DOOR.late * (S.up ? 2 : 1)) S.on = S.in; } return; }
      let want = now; const st = 0.04 * Math.sign(goal - now || 1);   // (as far toward the goal as his arm goes)
      if (far(now) > arm) { let best = now, b = far(now); for (let a = 0; a <= S.K.open; a += 0.04) if (far(a) < b - 1e-3) { b = far(a); best = a; } want = goal ? Math.max(now, best) : best; }   // (out: never back over him)
      else for (let a = now; Math.abs(a - now) < 0.3; a += st) { if (far(Math.max(0, Math.min(S.K.open, a))) > arm) break; want = Math.max(0, Math.min(S.K.open, a)); }
      if (goal === 0 && want < 0.045 && least < 0.045) want = 0;
      if (S.K.tuck && goal === 0 && now < (S.swing > 1 ? 0.22 : 0.06) && least < 0.045 && S.drew) { S.D.rotation.y = Math.max(0, now - (S.K.rate || KELO_DOOR.rate) * dt) * keloDoorWay(S.m); S.D.updateMatrixWorld(true); S.off = 0; return; }   // (drawn shut, it falls into its latch by itself, the last 3 degrees; he stood there 2 s with his palm 5 cm off)   // (swing: drawn at that pace, rad/s, it goes on by its own weight when his palm slips, nothing of him in its way. A frame's luck on the bulldozer: at 8 degrees his palm 6.6 cm off, it stood, and he with it for 2 s, his thigh in the console, BUG-680)
      if (now > 0.06) S.drew = true;
      keloDoorTurn(S, S.in, Math.max(least, want), dt); S.swing = goal ? 0 : (now - keloDoorAt(S)) / Math.max(1e-3, dt);
    }
// A door hinged behind him: what he holds is beside or behind his back. He turns toward it from the hips, as far as he needs to have it beside him, and back again
const KELO_DOOR_TWIST = { side: 1.15, in: 0.6, out: 0.2, rate: 3.2 };   // rad from straight ahead at which his arm still has it; the most he turns; rad/s
function keloDoorTwist(S, dt) {
      let want = 0; const G = keloGroup.rotation;
      if (S.K.back && S.part === 'climb' && S.on && S.on !== KELO_DOOR_TUCK && !(S.sat > 0)) {
        keloDoorPoint(S.m, S.K, S.on, keloDoorAt(S), _kdA).sub(keloGroup.position); const w = S.s === 'l' ? -1 : 1, b = Math.atan2(Math.sin(Math.atan2(_kdA.x, _kdA.z) - G.y), Math.cos(Math.atan2(_kdA.x, _kdA.z) - G.y)) * w;
        want = w * Math.max(0, Math.min((S.dir === 'in' && S.K.twist) || KELO_DOOR_TWIST[S.dir], (b < -2 ? b + 2 * Math.PI : b) - KELO_DOOR_TWIST.side));
      }
      const T = S.twist || 0, d = want - T, k = (S.twistV = Math.min(KELO_DOOR_TWIST.rate, (S.twistV || 0) + 12 * dt, Math.sqrt(24 * Math.abs(d)) + 0.05)); S.twist = T + Math.sign(d) * Math.min(Math.abs(d), k * dt); if (!d) S.twistV = 0;
      G.y += S.twist;
    }
// Getting out: from the seat his arm may have it no further. After 0.15 s without a move he goes on (he sat there 1.6 s for the last degree, his shins in the seat)
function keloDoorStuck(S, a, dt) { S.stuck = keloDoorHeld(S) && a - (S.was || 0) < 1e-4 ? (S.stuck || 0) + dt : 0; S.was = a; return S.stuck >= 0.15; }
// A door whose handle he does not reach from the ground: he works it from one of its steps (perch: where in the climb, in and out), his feet on the step, his other hand on the
// grab bar. way is then where his hips are, beside the door's free edge as it comes past him. True while he is at it; P and he himself go back to the climb's own place at the end
function keloDoorPerch(S, dt) {
      const K = S.K, P = keloGroup.position, goal = S.dir === 'in' ? K.open : 0; if (S.part !== 'perch') { S.part = 'perch'; S.step = 0; if (S.on !== K.out) S.on = null; S.off = 0; S.s = K.hand || 'l'; S.yaw = keloGroup.rotation.y; S.x = P.x; S.z = P.z; S.home = { x: P.x, z: P.z }; }
      const go = (x, z, v) => { const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz), k = Math.min(1, v * dt / Math.max(1e-6, d)); S.x += dx * k; S.z += dz * k; return d * (1 - k); }, at = a => { const w = keloDoorWayAt(K, a); return keloDoorStand(S.m, w[0], w[1], _kdS); };
      if (S.step === 0) { const w = at(keloDoorAt(S)), left = go(w.x, w.z, 1.6); if (left < 0.4) keloDoorHand(S, K.out, dt); if (left < 0.02 && keloDoorHeld(S)) S.step = 1; }
      else if (S.step === 1) { keloDoorHand(S, K.out, dt); keloDoorTurn(S, K.out, goal, dt); const w = at(keloDoorAt(S) + (S.off ? 0 : 0.1 * Math.sign(goal - keloDoorAt(S)))); go(w.x, w.z, 1.6); if (Math.abs(keloDoorAt(S) - goal) < 1e-3) { S.step = 2; S.on = null; } }
      else if (go(S.home.x, S.home.z, 1.6) < 0.02) { S.perched = true; S.part = 'climb'; if (S.dir === 'out') S.part = 'down'; }
      if (K.face) { const want = S.step === 2 ? 0 : K.face[0] + (K.face[1] - K.face[0]) * keloDoorAt(S) / K.open, d = want - (S.face || 0); S.face = (S.face || 0) + Math.sign(d) * Math.min(Math.abs(d), 3 * dt); if (S.part !== 'perch' && Math.abs(S.face) > 0.02) { S.part = 'perch'; S.perched = false; } keloGroup.rotation.y = S.yaw + S.face; }   // (a door that swings out beside him: he turns to it, and back before he goes on)
      P.x = S.x; P.z = S.z; return S.part === 'perch';
    }
// Meanwhile his other hand holds on to the grab bar (drop: that part of his arm's length lower than his shoulder: a mirror stands at that height on the dozer's)
function keloDoorPerchBar(S, o) {
      const H = S.bar || (S.bar = { from: keloGroup.worldToLocal(keloDoorPalm(o, new THREE.Vector3())), arc: {}, p: new THREE.Vector3(), t: 0 }); H.t += (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60;
      const B = S.K.drop && S.C.bar, to = B ? keloCabBarPoint(B[0].getWorldPosition(_kdA), B[1].getWorldPosition(_kdB), o, _kdH, S.K.drop) : keloCabGrabPoint(S.C, o, _kdH), k = Math.min(1, H.t / KELO_DOOR.reachS); keloCabBarHeld(o); return k >= 1 ? H.p.copy(to) : keloCabHandWay(H.from, to, k, H.p, H.arc);
    }
function keloDoorPerchReach(S, sure) { const h = S.s, o = h === 'l' ? 'r' : 'l', R = { l: null, r: null }; R[o] = keloDoorPerchBar(S, o); if (S.on) { if (sure) R.sure = h; R[h] = keloDoorHandAt(S, S.p || (S.p = new THREE.Vector3())); } return R; }
// tuck [from where in the climb, to the side, up, forward]: from there on his other hand is by his chest till the door is shut. He turns to the pull from the hips,
// and that hand swept out through the front post
function keloDoorTuck(S, R, o, u) {
      const T = S.K.tuck; if (!T || !S.up || u <= T[0] || (S.part !== 'climb' && !S.tuck)) return false;
      const H = S.tuck || (S.tuck = { from: keloGroup.worldToLocal(keloDoorPalm(o, new THREE.Vector3())), arc: {}, p: new THREE.Vector3(), to: new THREE.Vector3(), t: 0 }); H.t += (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60;
      keloCabHandWay(H.from, keloGroup.localToWorld(H.to.set((o === 'l' ? -1 : 1) * T[1] * 1.6, T[2] * 1.6, T[3] * 1.6)), Math.min(1, H.t / 0.3), H.p, H.arc);
      if (S.part === 'done') H.p.lerp(R[o] || keloDoorPalm(o, _kdH), smoothstep(Math.min(1, S.let / 0.35))); R[o] = H.p; return true;
    }
// Shut from outside: he lets go of the handle and turns to where he is going, as fast as he turns on his feet. True while he is at it
function keloDoorLet(S, to, dt) {
      S.on = null; S.let += dt; S.vx = S.vz = 0; const t = Math.atan2(Math.sin(to - S.yaw), Math.cos(to - S.yaw)); S.yaw += Math.sign(t) * Math.min(Math.abs(t), 4.5 * dt);
      return (S.let < KELO_DOOR.letS || Math.abs(t) > 0.02) && S.let < 1;
    }
// Shut from the seat: from the seat's own way (yaw) back into the climb's turn, over 0.35 s
function keloDoorBackTurn(S, yaw, climb) { const d = yaw - climb; return climb + Math.atan2(Math.sin(d), Math.cos(d)) * (1 - smoothstep(Math.min(1, S.let / 0.35))); }
if (typeof updateVehicles === 'function' && typeof keloCabOf === 'function') {
  const doorBaseUpdate = updateVehicles; let last = 0;
  updateVehicles = function (t) {
      doorBaseUpdate(t);
      const dt = Math.max(1e-3, Math.min(0.05, (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60)), cur = keloClip.cur, m = state.riding ? vehicleMeshes[state.riding] : null; if (!m) { if (keloDoor && keloDoor.dir === 'in') keloDoor = null; last = 0; return; }
      if (last !== state.riding) { last = state.riding; const v = state.vehicles.find(q => q.id === state.riding); keloDoor = v && keloDoorOf(m) ? keloDoorStart(v, m, 'in') : null; }
      const S = keloDoor; if (!S || S.dir !== 'in') return; const P = keloGroup.position, K = S.K, C = S.C, inn = cur && cur.A.name === 'drive' && cur.phase === 'in' && C.inCur === cur;
      if (S.part === 'walk') {
        if (inn) {
          cur.t = 0; cur.sp = 0; const face = keloGroup.rotation.y - C.turnFrom; let left; S.t += dt;
          P.set(S.x, S.y, S.z); keloGroup.rotation.y = S.yaw;   // (where he was last drawn: his hand's way begins from there. From where the climb had put him it jumped 46 cm as he changed his hold)
          if (S.step === 0) { const w = keloDoorWayFit(S, 0); left = keloDoorGo(S, w[0], w[1], keloDoorFace(S, K.out), dt, keloDoorFloor(S)); if (left < 0.25) keloDoorHand(S, K.out, dt); if (left < 0.02 && keloDoorHeld(S)) S.step = 1; }
          else if (S.step === 1) { const was = keloDoorAt(S); keloDoorTurn(S, K.out, K.open, dt); const a = keloDoorAt(S), w = keloDoorWayFit(S, Math.min(K.open, a + (S.off ? 0 : S.up ? 0.12 : 0.25))); left = keloDoorGo(S, w[0], w[1], keloDoorFace(S, K.out), dt, keloDoorFloor(S)); if (was >= K.open - 1e-3) { S.step = 2; keloDoorHand(S, KELO_DOOR_TUCK, 0); } }
          else if (S.step === 2) { keloDoorHand(S, KELO_DOOR_TUCK, dt); left = keloDoorGo(S, K.via[0], K.via[1], S.up ? keloCab.last.faceYaw : keloCab.last.seatYaw, dt, keloDoorFloor(S)); if (left < 0.12) S.step = 3; }
          else { left = keloDoorGo(S, K.at[0], K.at[1], S.up ? keloCab.last.faceYaw : keloCab.last.seatYaw, dt, keloDoorFloor(S)); keloDoorHand(S, left < 0.35 && !S.up ? K.in : KELO_DOOR_TUCK, dt); if (left < 0.02 && (S.up || S.on === K.in) && keloDoorHeld(S) && !S.feet.go) {
            if (S.up) S.on = null;   // (up its steps: the pull once he is up there)
            S.part = 'climb'; C.inFrom = C.wrap.worldToLocal(new THREE.Vector3(S.x, S.y, S.z)); C.turnFrom = Math.atan2(Math.sin(S.yaw - face), Math.cos(S.yaw - face)); C.inFeet = { L: C.wrap.worldToLocal(S.feet.L.clone()), R: C.wrap.worldToLocal(S.feet.R.clone()) }; C.handCur = null; } }
          keloDoorFeet(S, dt);
        }
        else if ((S.idle = (S.idle || 0) + dt) > 3) { keloDoor = null; return; }   // (no climb came)
        P.set(S.x, S.y, S.z); keloGroup.rotation.y = S.yaw; return;
      }
      if (K.perch && !S.perched && (S.part === 'perch' || S.part === 'climb')) { if (!inn) { if ((S.idle = (S.idle || 0) + dt) > 3) keloDoor = null; return; } if (S.part === 'perch' || (C.climbU || 0) >= K.perch[0]) { cur.sp = 0; keloDoorPerch(S, dt); } else if (C.climbU > K.perch[0] - KELO_DOOR.soon) { S.s = K.hand || 'l'; keloDoorHand(S, K.out, dt); } return; }   // (his hand goes to the handle as his foot comes onto the step)
      if (S.part === 'climb') {
        if (!S.up) keloGroup.rotation.y = keloCab.last.seatYaw; keloDoorTwist(S, dt); S.u = C.climbU || 0; keloDoorFollow(S, 0, dt); const shut = keloDoorAt(S) < 1e-4;
        if (inn && !shut && cur.t > cur.clip.d - 0.12) { cur.t = Math.min(cur.t, cur.clip.d - (S.up ? 0.02 : 0.06)); if (!S.up || cur.t > cur.clip.d - 0.03) { cur.sp = 0; S.sat = (S.sat || 0) + dt; } }   // (seated, till it is shut)
        // (he goes no further in than his arm has the door, till it is as near as it can come behind him)
        if (S.up && inn && !shut && S.u > (K.back ? K.take + 0.06 : 0.72) && !(K.slow && S.u < K.stop[0] && S.far > KELO_DOOR.arm) && (!keloDoorHeld(S) || (K.stop && S.u >= K.stop[0]) || keloDoorAt(S) > S.least + (S.far > KELO_DOOR.arm * 0.85 ? 0.03 : 0.15)) && (!K.back || keloDoorAt(S) > (K.last || 0.45)) && (S.wait = (S.wait || 0) + dt) < 2) cur.sp = 0;   // (hinged behind him: the last of it from the seat)
        if (K.brisk && inn && S.u < K.brisk[0]) cur.sp *= 1 + (K.brisk[1] - 1) * Math.min(1, (K.brisk[0] - S.u) / 0.08);   // (both feet still on the ground, only his hand on its way to the bar: he stood 1.6 s before the open door)
        if (K.slow && inn && !shut && S.u > K.take && keloDoorHeld(S) && keloDoorAt(S) > K.last) { const at = keloDoorAt(S); cur.sp *= Math.max(K.slow, Math.min(1, (KELO_DOOR.arm * 1.02 - S.far) / 0.13, 1 - (at - S.least - 0.05) / 0.3)); }   // (a wide cab: no faster in than the door comes after him)
        if (shut) { S.part = 'done'; S.let = 0; }
      } else {
        keloDoorTwist(S, dt);
        if (!S.up) keloGroup.rotation.y = keloDoorBackTurn(S, keloCab.last.seatYaw, keloGroup.rotation.y);   // (back into the climb's own turn, not 35 degrees in a frame)
        if ((S.let += dt) > 0.35 && Math.abs(S.twist || 0) < 0.01) keloDoor = null;
      }
    };
  const doorBaseReach = keloClipRideReach;
  keloClipRideReach = function () {
      const G = doorBaseReach(), S = keloDoor; if (S && S.dir === 'in' && S.part === 'perch') return keloDoorPerchReach(S); if (!S || S.dir !== 'in') return G; if (!S.on) { const R = { l: G && G.l || null, r: G && G.r || null }; return keloDoorTuck(S, R, S.s === 'l' ? 'r' : 'l', S.C.climbU || 0) ? R : G; }
      const p = keloDoorHandAt(S, S.p || (S.p = new THREE.Vector3())), R = { l: G && G.l || null, r: G && G.r || null };
      if (S.part === 'walk') R[S.s === 'l' ? 'r' : 'l'] = null;   // (the climb's own reach for the bar had it 52 cm off in a frame, he at the grain truck's door)
      if (S.part === 'done') { if (!R[S.s]) return G; p.lerp(R[S.s], smoothstep(Math.min(1, S.let / 0.35))); }
      // (his other hand to the wheel as he goes in: it hung down through the seat)
      const o = S.s === 'l' ? 'r' : 'l', u = S.C.climbU || 0; if (S.part === 'climb' && !S.up && S.C.hand[o] && u > 0.08) { if (!S.other) S.other = { from: keloGroup.worldToLocal(keloDoorPalm(o, new THREE.Vector3())), arc: {}, p: new THREE.Vector3() }; R[o] = keloCabHandWay(S.other.from, S.C.hand[o].getWorldPosition(_kdH), (u - 0.08) / 0.4, S.other.p, S.other.arc); }
      keloDoorTuck(S, R, o, u);
      if (S.K.back && S.part === 'climb') keloCabBarHeld(S.s);   // (a door hinged behind him is behind his shoulder, as a grab bar is: held to 16 cm behind it, his palm stayed that far off the pull, js/kelo-ik.js)
      R[S.s] = p; R.sure = S.s; R.upright = S.up; if (S.s === 'l') keloIK.reachWL = 1; else keloIK.reachWR = 1; return R;
    };
  const doorBaseFeet = keloCabClimbFeet;
  keloCabClimbFeet = function (dir, C) { const S = keloDoor; return S && (S.part === 'walk' || (S.part === 'done' && dir === 'out')) && S.feet && S.dir === dir ? Object.assign(S.out || (S.out = { maxR: 0.998, climb: true }), { L: S.feet.L, R: S.feet.R }) : doorBaseFeet(dir, C); };
  const doorBaseRoot = keloClipRoot;
  keloClipRoot = function (dt) {
      const cur = keloClip.cur, L = keloCab.last, out = cur && cur.A.name === 'drive' && cur.phase === 'out' && !state.riding && L ? cur : null, P = keloGroup.position; let S = keloDoor;
      if (out && (!S || S.dir !== 'out' || S.cur !== out)) { const v = state.vehicles.find(q => q.id === L.id), m = v && vehicleMeshes[v.id]; S = m && keloDoorOf(m) ? keloDoorStart(v, m, 'out') : null; if (S) { S.cur = out; keloDoor = S; if (!S.K.perch) keloDoorStand(m, S.K.way[0][1], S.K.way[0][2], _kdS); if (!S.K.perch && vehClimb && Math.hypot(vehClimb.to.x - _kdS.x, vehClimb.to.z - _kdS.z) > 0.8 * 1.6) S = keloDoor = null; } }
      if (!out || !S || S.dir !== 'out') { if (S && S.dir === 'out') keloDoor = null; return doorBaseRoot(dt); }
      const K = S.K, y = P.y, pre = P.clone(); if (K.at) { keloDoorStand(S.m, K.at[0], K.at[1], P); P.y = y; } doorBaseRoot(dt); const to = keloGroup.rotation.y;
      if (S.part === 'down') return; if (K.perch && S.part === 'climb' && !S.early && keloCab.out && keloCab.out.u > K.perch[1] - KELO_DOOR.soon && keloDoorAt(S) > K.open - 0.01) { S.s = K.hand || 'l'; S.on = null; S.early = true; } if (S.early && S.part === 'climb') keloDoorHand(S, K.out, dt); if (K.perch && (S.part === 'perch' || (keloCab.out && keloCab.out.u >= K.perch[1]))) { out.sp = 0; keloDoorPerch(S, dt); if (keloMotion && keloMotion.root && keloMotion.root.prev) keloMotion.root.prev.copy(P); return; }
      if (S.part === 'climb') {
        const u = keloCab.out ? keloCab.out.u : 0; keloDoorTwist(S, dt); S.u = u; if (!S.early) keloDoorFollow(S, K.open, dt); const a = keloDoorAt(S);
        if (!S.up) keloGroup.rotation.y = L.seatYaw; if (((u < 0.05 ? (K.back ? (S.shove === undefined || a < K.open - 0.25) : !keloDoorStuck(S, a, dt)) && a < (K.first !== undefined ? K.first : S.up ? 0.06 : 0.12) : a < S.least + (S.up ? -0.01 : 0.02) && a < K.open - (S.up ? 0.08 : 0.01)) || (S.up && !K.back && u > 0.4 && u < 0.5 && a < K.open - 0.08) || (K.stop && u >= K.stop[1] && u < K.stop[1] + 0.06 && S.shove === undefined)) && (S.wait = (S.wait || 0) + dt) < (S.up ? 1.6 : 0.9)) out.sp = 0;   // (it opens before he goes out by it; never stands there for good)
        if (out.t > out.clip.d * 0.985 - 0.01) { out.t = out.clip.d * 0.985; out.sp = 0; if (a >= K.open - 0.02 || (S.stood = (S.stood || 0) + dt) > 0.4) {   // (as far as his arm goes: waiting for the last of it he stood there for good, on a field)
          S.part = 'walk'; S.step = 0; S.x = P.x; S.z = P.z; S.y = pre.y; S.yaw = keloGroup.rotation.y; S.feet = keloDoorFeetFrom(keloDoorShownFeet()); } }
      } else if (S.part === 'walk') {
        out.t = out.clip.d * 0.985; out.sp = 0; P.set(S.x, S.y, S.z); keloGroup.rotation.y = S.yaw; let left; const w1 = keloDoorWayFit(S, keloDoorAt(S));
        if (S.step === 0) { S.on = null; left = keloDoorGo(S, K.via[0], K.via[1], S.up ? L.faceYaw : L.seatYaw, dt, pre.y); if (left < 0.12) S.step = 1; }
        else if (S.step === 1) { left = keloDoorGo(S, w1[0], w1[1], keloDoorFace(S, K.out), dt, pre.y); if (left < 0.6) keloDoorHand(S, K.out, dt); else S.on = null; if (left < 0.05 && keloDoorHeld(S)) S.step = 2; }
        else { keloDoorTurn(S, K.out, 0, dt); const w = keloDoorWayFit(S, Math.max(0, keloDoorAt(S) - (S.up ? 0.12 : 0.25))); left = keloDoorGo(S, w[0], w[1], keloDoorFace(S, K.out), dt, pre.y); if (keloDoorAt(S) < 1e-4 && left < 0.05) { S.part = 'done'; S.let = 0; } }
        keloDoorFeet(S, dt); P.set(S.x, S.y, S.z); keloGroup.rotation.y = S.yaw;
      } else {   // (shut: he lets go of it and steps round to where the climb ends. All of that was one frame: 80 degrees round, his hands 18 to 45 cm)
        const going = keloDoorLet(S, to, dt), k = Math.min(1, S.let / KELO_DOOR.letS);
        if (going) { out.t = out.clip.d * 0.985; out.sp = 0; } else out.sp = 1;
        P.set(S.x, S.y, S.z).lerp(pre, smoothstep(k)); const x = S.x, z = S.z; S.x = P.x; S.z = P.z; keloDoorFeet(S, dt); S.x = x; S.z = z; keloGroup.rotation.y = S.yaw;
      }
      if (keloMotion && keloMotion.root && keloMotion.root.prev) keloMotion.root.prev.copy(P);
    };
  const doorBaseGrab = keloCabGrabOut;
  keloCabGrabOut = function () {
      const G = doorBaseGrab(), S = keloDoor; if (!S || S.dir !== 'out' || S.part === 'down') return G; if (S.part === 'perch') return keloDoorPerchReach(S, true); const R = { l: G && G.l || null, r: G && G.r || null };
      const o = S.s === 'l' ? 'r' : 'l', u = keloCab.out ? keloCab.out.u : 0; if (S.part === 'climb' && !S.up && S.C.hand[o] && u < 0.6) { const H = S.other || (S.other = { arc: {}, p: new THREE.Vector3() }); if (u < 0.3) R[o] = S.C.hand[o].getWorldPosition(H.p); else { if (!H.palm) H.palm = keloGroup.worldToLocal(keloDoorPalm(o, new THREE.Vector3())); R[o] = keloCabArc(H.palm, keloCabPalmRaw(o, _kdS), (u - 0.3) / 0.3, H.p, H.arc); } }
      if (S.part === 'done') { const H = S.drop || (S.drop = { from: keloGroup.worldToLocal(keloDoorPoint(S.m, S.K, S.K.out, 0, new THREE.Vector3())), arc: {}, p: new THREE.Vector3() }); R[o] = null; R[S.s] = keloCabArc(H.from, keloCabPalmRaw(S.s, _kdS), Math.min(1, S.let / KELO_DOOR.letS), H.p, H.arc); R.sure = S.s; }   // (from the handle to where his arm hangs)
      if (S.part === 'walk') R.l = R.r = null; if (S.on && S.K.back && S.part === 'climb') keloCabBarHeld(S.s); if (S.on && S.part !== 'done') R.sure = S.s, R[S.s] = keloDoorHandAt(S, S.p || (S.p = new THREE.Vector3())); return R;
    };
  // He gets in from where he stands to take the handle
  // (with antlers or a wide hat a step further out: he turned round there and they went 10 to 22 cm through the tank's box beside the door)
  const keloDoorFar = () => (typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && KELO_DOOR_FAR[keloSkinBuilt.skin]) || 0;
  const keloDoorClearOf = (m, K, far) => { const q = keloDoorStand(m, K.way[0][1], K.way[0][2], _kdS), a = m.rotation.y, z = -keloDoorSide(m) * far, w = { x: q.x + Math.sin(a) * z, z: q.z + Math.cos(a) * z }; return typeof boardingSpotInside === 'function' && boardingSpotInside(w) ? null : w; };
  // (and out, the door shut, everyone takes that step before he turns to go: a plume went 24 cm through the box as he turned)
  const doorBaseClimb = vehClimbStart;
  vehClimbStart = function (v, dir, from, to) {
      const m = dir === 'out' && v && vehicleMeshes[v.id], K = m && keloDoorOf(m), w = K && !K.perch && to && keloDoorClearOf(m, K, keloDoorFar() || KELO_DOOR_OFF);
      return doorBaseClimb.call(this, v, dir, from, w && Math.hypot(w.x - to.x, w.z - to.z) < 0.8 * 1.6 ? w : to);
    };
  const doorBaseSpot = boardingSpot;
  boardingSpot = function (v) {
      const p = doorBaseSpot(v), m = p && v && vehicleMeshes[v.id], K = m && keloDoorOf(m); if (!K || K.perch) return p;
      const far = keloDoorFar(), w = far && keloDoorClearOf(m, K, far); if (w && Math.hypot(w.x - p.x, w.z - p.z) < 1.5 * 1.6) return w;
      const q = keloDoorStand(m, K.way[0][1], K.way[0][2], _kdS);
      return Math.hypot(q.x - p.x, q.z - p.z) < 1.5 * 1.6 && !(typeof boardingSpotInside === 'function' && boardingSpotInside(q)) ? { x: q.x, z: q.z } : p;
    };
}
const keloDoorSideways = () => Boolean(keloDoor && keloDoor.dir === 'in' && !keloDoor.C.steps.length);
// js/boarding.js leaves a door to his hand: he can work this one, and is at it, or it is shut
const keloDoorByHand = (v, m) => Boolean(keloDoorNow(m)) && ((keloDoor && keloDoor.v.id === v.id) || Math.abs(m.userData.door.rotation.y) < 1e-4 || (typeof vehClimb !== 'undefined' && vehClimb && vehClimb.id === v.id)) && !keloDoorNobody(v);
// (he climbs in or out and no hand is at it: then it opens by itself. The tow truck's stayed shut, its model only just there, and he went in through it, 12.5 cm)
function keloDoorNobody(v) { return !keloDoor && typeof vehClimb !== 'undefined' && Boolean(vehClimb) && vehClimb.id === v.id && driveGameMs() - vehClimb.t0 > (vehClimb.dir === 'in' ? 100 : 250); }
