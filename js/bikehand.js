// Kelo-bot-1 — js/bikehand.js
// No room to turn where the bike stands (before the Post Office, between two houses): he gets off, takes it by the bar and the saddle, lifts
// the rear wheel a hand's breadth and walks it round on its front wheel, and rides on from there. Before, he left it there and walked home.
//   bikeTurnByHand(v, h)   to heading h, or as near to it as there is room. True once it stands so
//   bikeInHand()           its model while he has it in his hands, or null (js/solid.js: his own then, not a thing in his way)
const BIKE_HAND = { lift: 0.18, off: 0.66, back: 0.96, rate: 0.8, step: 1.6, lag: 0.3, near: 0.7 };   // units (1.6 a metre); rate: rad/s at most
let bikeHeld = null;   // { v, m, up: 0..1 }
function bikeInHand() { return bikeHeld && bikeHeld.m; }
// Where its front wheel stands and how long it is between its wheels, on its own line
function bikeAxles(m) {
      const xs = []; m.updateMatrixWorld(true); const back = new THREE.Matrix4().copy(m.matrixWorld).invert(), p = new THREE.Vector3();
      m.traverse(o => { if (o.userData && o.userData.wheelRadius) xs.push(p.setFromMatrixPosition(o.matrixWorld).applyMatrix4(back).x); });
      return xs.length > 1 ? { front: Math.max(...xs), rear: Math.min(...xs) } : { front: 0.85, rear: -0.85 };
    }
const bikeWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// The bike at rotation.y r with its front wheel at P, and where he walks: at its side s (+1 its right), behind the front wheel
function bikePose(P, A, r, s) {
      const fx = Math.cos(r), fz = -Math.sin(r), sx = Math.sin(r) * s, sz = Math.cos(r) * s;
      return { x: P.x - fx * A.front, z: P.z - fz * A.front, rotY: r, he: { x: P.x - fx * BIKE_HAND.back + sx * BIKE_HAND.off, z: P.z - fz * BIKE_HAND.back + sz * BIKE_HAND.off }, face: Math.atan2(-sx * BIKE_HAND.back - fx * BIKE_HAND.off, -sz * BIKE_HAND.back - fz * BIKE_HAND.off) };   // (the way he walks with it, round its front wheel)
    }
// Ways round: from either side of it (he pushes it away from him), to h or a little short of it or past it, that have room for the bike and for him
function bikeWays(v, m, h) {
      const A = bikeAxles(m), r0 = Number.isFinite(v.rotY) ? v.rotY : m.rotation.y, P = { x: v.x + Math.cos(r0) * A.front, z: v.z - Math.sin(r0) * A.front }, out = [];
      const clear = q => !pointBlocked(q.x, q.z, q) && !(typeof drvBadGround === 'function' && drvBadGround(q.x, q.z));
      for (const s of [1, -1]) {
        const he = bikePose(P, A, r0, s).he, far = Math.hypot(state.botPos.x - he.x, state.botPos.z - he.z);
        for (const more of [0, 0.3, -0.3, 0.6, -0.6]) {
          const turn = ((-s * (h - Math.PI / 2 - r0) + more) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
          if (turn < 0.3 || turn > 5) continue;
          out.push({ P, A, r0, s, turn, cost: turn * 1.2 + far + Math.abs(more) * 2, clear });
        }
      }
      return out.sort((a, b) => a.cost - b.cost);
    }
function bikeWayFree(v, W) {
      const n = Math.ceil(W.turn / 0.2), at = k => bikePose(W.P, W.A, W.r0 - W.s * W.turn * k / n, W.s), poses = Array.from({ length: n }, (_, i) => at(i + 1));
      if (![at(0), ...poses].every(q => W.clear(q.he))) return false;
      return typeof smFree !== 'function' || !smFree(v, poses, ['kelo']);
    }
// His hands: the one on the bar's near grip, the other on the saddle
function bikeGrips() {
      const B = bikeHeld; if (!B) return null;
      const C = typeof keloCabOf === 'function' ? keloCabOf(B.m) : null, w = o => o.getWorldPosition(new THREE.Vector3());
      B.m.updateMatrixWorld(true);
      const local = (x, y, z) => B.m.localToWorld(new THREE.Vector3(x, y, z)), S = B.m.userData.seat || { x: -0.33 };
      const near = C && C.grip && C.grip.L && C.grip.R ? [w(C.grip.L), w(C.grip.R)].sort((a, b) => a.distanceTo(keloGroup.position) - b.distanceTo(keloGroup.position))[0] : local(0.6, 1.5, 0.4 * B.s);
      return { l: near, r: local(S.x - 0.05, B.saddle, 0.06 * B.s) };
    }
function bikeSet(W, r, up) { Object.assign(bikeHeld, { W, r, up }); bikeHandPose(); }
// (every frame too, js/vehicles.js, that sets a parked one down on the ground)
function bikeHandPose() {
      const B = bikeHeld, W = B && B.W; if (!W) return;
      const q = bikePose(W.P, W.A, B.r, W.s), tip = Math.asin(Math.min(0.5, BIKE_HAND.lift * B.up / (W.A.front - W.A.rear)));
      Object.assign(B.v, { x: q.x, z: q.z, rotY: B.r });
      B.m.rotation.y = B.r; B.m.rotation.z = -tip; B.m.position.set(q.x, (typeof vehicleGroundY === 'function' ? vehicleGroundY(B.v) : B.m.position.y) + Math.sin(tip) * W.A.front, q.z);
    }
async function bikeTurnByHand(v, h) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || !Number.isFinite(h) || state.riding || bikeHeld || typeof keloTween !== 'function' || typeof pointBlocked !== 'function') return false;
      const W = bikeWays(v, m, h).find(q => bikeWayFree(v, q));
      if (!W) return false;
      if (typeof drvNote === 'function') drvNote('bike-by-hand', { turn: +(-W.s * W.turn).toFixed(2), side: W.s });
      state.moodTitle = 'Turning the bike round by hand'; state.speechBubble = 'No room to turn here. I\'ll lift it round.';
      if (typeof renderAllUI === 'function') renderAllUI();
      const from = bikePose(W.P, W.A, W.r0, W.s), dist = p => Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z);
      if (typeof choreStand !== 'function' || !(await choreStand(from.he.x, from.he.z, from.face, 0.25)) || dist(from.he) > BIKE_HAND.near) return false;
      const box = new THREE.Box3().setFromObject(m), S = m.userData.seat || {}, hold = bikeGrips;
      bikeHeld = { v, m, s: W.s, up: 0, saddle: Number.isFinite(S.y) ? S.y + (typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3) - 0.04 : Math.min(1.2, box.max.y - box.min.y - 0.3) };
      let done = 0;
      try {
        setKeloReach(hold, 60000); keloReach.walk = true;
        await new Promise(r => setTimeout(r, 700));
        await keloTween(500, k => bikeSet(W, W.r0, k * k * (3 - 2 * k)));
        keloReach.held = true;   // (his hands stay on it exactly as it goes round: eased after it they hung 18 cm behind)
        const ran = keloClock(); let last = ran(), held = 0;
        while (done < W.turn) {
          await keloNextFrame(); const now = ran(), dt = Math.min(0.1, (now - last) / 1000); last = now;
          if (state.riding || vehicleMeshes[v.id] !== m) return false;
          const q = bikePose(W.P, W.A, W.r0 - W.s * done, W.s);
          // (his feet go round with it a step at a time, as js/escooter.js scooterStepTo: by his walk, that takes wide bends, he was behind it and beside it)
          if (dist(q.he) > BIKE_HAND.lag) { held += dt; if (held > 3) break; }
          else held = 0;
          const e = Math.min(1, BIKE_HAND.step * dt / Math.max(1e-6, dist(q.he))), near = bikeWrap(q.face - state.botRotY);
          state.botPos.x += (q.he.x - state.botPos.x) * e; state.botPos.z += (q.he.z - state.botPos.z) * e; state.targetPos = { ...state.botPos };
          state.botRotY += Math.sign(near) * Math.min(Math.abs(near), 2.5 * dt); if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = state.botRotY;
          bikeSet(W, W.r0 - W.s * done, 1);
          if (!held) done = Math.min(W.turn, done + dt * BIKE_HAND.rate * Math.min(1, 0.3 + done * 2, 0.3 + (W.turn - done) * 2));
        }
        await keloTween(500, k => bikeSet(W, W.r0 - W.s * done, 1 - k * k * (3 - 2 * k)));
      } finally {
        clearKeloReach(hold); keloReach.walk = false; m.rotation.z = 0; bikeHeld = null; state.targetPos = { ...state.botPos };
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
      }
      return done > 0.3;
    }
