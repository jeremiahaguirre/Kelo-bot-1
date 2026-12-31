// Kelo-bot-1 — js/cabcontrols.js
// Loaded after js/kelo-cab.js. What he steers and works a machine with moves with what the machine does (BUG-559: in a vehicle's
// Blender file the wheel is ctl_steering, and nothing turned it).
//   - The steering wheel, the file's own or the drawn one, turns with the front wheels on its own slanted column: CAB_WHEEL.ratio times
//     them (a real one turns 15 to 20 times: his arms could not follow that in the second a turn takes here), to the left when he goes left.
//   - His hands stay on the rim and go round with it. One that has come far from its place lets go, passes just over the rim back to
//     where it can go on pulling, and takes hold again, while the other one holds. Never both at once.
//   - Joysticks, levers and handlebars of the machines without a wheel tip with the part they move. His hands hang on them (js/kelo-cab.js).
// Turned before his pose each frame (js/vehicles.js boatOarsBeforePose): after it, his hands trail them by a frame.
const CAB_WHEEL = { ratio: 3.2,
  rate: 2.4, acc: 12, // rad/s, rad/s2: as fast as two hands can pass it on; the front wheels may be a moment ahead
  down: 0.3,      // rad his hands' own places are below the file's marks (10 and 2 o'clock -> 9 and 3): up there his forearms lay in the rim
  // (never near the rim's top: that is beyond his arms, and he leaned 12 degrees forward into the wheel for it)
  over: 0.3,      // rad from its own place at which a hand that goes up toward the top lets go
  under: 0.55,    // ... and one that goes down
  back: { over: 0.55, under: 0.2 },   // so far against the turn each takes hold again
  most: 1.5,      // further round no arm goes: the rim slides through
  pass: [0.16, 0.14], // s for the passing, and s more for each rad of the way
  lift: 0.035 * 1.6, // off the rim, toward him
  still: 0.35 };  // s without a turn after which a hand goes back to its own place
const _cwQ = new THREE.Quaternion(), _cwE = new THREE.Euler(), _cwV = new THREE.Vector3(), _cwA = new THREE.Vector3();
function cabHandsNew() { return { l: { a: 0, go: null }, r: { a: 0, go: null }, still: 0 }; }
// One frame of his two hands on the rim. d: how far the wheel turned, counted to the left as he sees it. a: how far round from its own
// place each hand is, the same way. l: the hand on his right (js/kelo-cab.js), which goes up over the top in a turn to the left.
function cabHandsStep(S, d, dt, W = CAB_WHEEL) {
      S.still = Math.abs(d) > 0.02 * dt ? 0 : S.still + dt;
      const way = Math.sign(d);
      for (const s of ['l', 'r']) {
        const H = S[s];
        if (H.go) {
          H.go.t = Math.min(1, H.go.t + dt / H.go.s);
          const k = H.go.t * H.go.t * (3 - 2 * H.go.t);
          H.a = H.go.from + (H.go.to - H.go.from) * k;
          H.off = Math.sin(Math.PI * H.go.t);
          if (H.go.t >= 1) { H.go = null; H.off = 0; }
        } else H.a = Math.max(-W.most, Math.min(W.most, H.a + d));
      }
      if (S.l.go || S.r.go) return S;
      const past = s => { const a = S[s].a * way, top = (s === 'l') === (way > 0); return way ? a - (top ? W.over : W.under) : S.still > W.still ? Math.abs(S[s].a) - 0.1 : -1; };
      const pl = past('l'), pr = past('r'), s = pl >= pr ? 'l' : 'r';
      if (Math.max(pl, pr) > 0) { const from = S[s].a, to = -way * ((s === 'l') === (way > 0) ? W.back.over : W.back.under); S[s].go = { from, to, t: 0, s: W.pass[0] + W.pass[1] * Math.abs(to - from) }; }
      return S;
    }
// The wheel's own axis (in its own frame), made to point at him, from how it stands in the model: the files' wheels turn round their x,
// the drawn ones round their z. Counted round it, a turn to the left is a positive one.
function cabWheelMake(o, m, axis) {
      const rest = (o.userData.restQuaternion || o.quaternion).clone(), ax = axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      m.updateMatrixWorld(true);
      // (toward him: back or up, whichever it does more of)
      const was = o.quaternion.clone(); o.quaternion.copy(rest); o.updateMatrixWorld(true);
      _cwV.copy(ax).transformDirection(o.matrixWorld); _cwA.set(-1, 1, 0).transformDirection(m.matrixWorld);
      o.quaternion.copy(was); o.updateMatrixWorld(true);
      if (_cwV.dot(_cwA) < 0) ax.negate();
      return { o, rest, ax, at: 0 };
    }
function cabWheelTurn(w, at) { w.o.quaternion.copy(w.rest).multiply(_cwQ.setFromAxisAngle(w.ax, at)); w.at = at; w.o.userData.turned = -at * w.ax.z; }   // (turned: as js/kelo-clips.js counts it, for hands on a drawn rim)
// What a vehicle has to steer with: looked up again when its Blender file has come (its cab is found anew then)
function cabSteerOf(m, rs) {
      const C = typeof keloCabOf === 'function' ? keloCabOf(m) : null;
      if (rs.ctl && rs.ctlOf === C && rs.ctl.n === rs.steering.length) return rs.ctl;
      rs.ctlOf = C;
      const ctl = C && C.model.userData.controls || {}, T = { C, ctl, n: rs.steering.length, wheel: null, hands: null, grips: null, lever: {} };
      if (ctl.steering) T.wheel = cabWheelMake(ctl.steering, m, 'x');
      const drawn = rs.steering.map(s => rs.drawnWheels && rs.drawnWheels.find(w => w.o === s.o) || cabWheelMake(s.o, m, 'z'));
      rs.drawnWheels = drawn; T.drawn = drawn;
      const on = T.wheel || drawn.find(w => C && C.hand.l && C.hand.l.parent === w.o);
      if (on && C && C.hand.l && C.hand.r && C.hand.l.parent === on.o && C.hand.r.parent === on.o) {
        T.on = on; T.hands = cabHandsNew();
        T.grips = ['l', 'r'].map(s => ({ s, o: C.hand[s], at: C.hand[s].userData.cabAt || (C.hand[s].userData.cabAt = C.hand[s].position.clone()) }));
        for (const g of T.grips) g.at = g.at.clone().applyAxisAngle(on.ax, g.s === 'l' ? -CAB_WHEEL.down : CAB_WHEEL.down);
        const k = on.o.getWorldScale(_cwV).x / (m.getWorldScale(_cwA).x || 1); T.lift = CAB_WHEEL.lift / (k || 1);
      }
      // (one hand on the wheel, the other on the mast's lever)
      if (on && C && C.mast && C.hand.r && C.hand.r.parent === on.o) {
        T.on = on; T.one = { s: 'r', o: C.hand.r, at: (C.hand.r.userData.cabAt || (C.hand.r.userData.cabAt = C.hand.r.position.clone())).clone().applyAxisAngle(on.ax, CAB_WHEEL.down) };
      }
      return (rs.ctl = T);
    }
// The wheel after the front wheels: gets up to speed, and slows down onto the angle it wants
function cabWheelSlew(T, want, dt, W = CAB_WHEEL) {
      const d = want - T.at, h = W.acc * dt / 2, v = Math.sign(d) * Math.min(W.rate, Math.sqrt(h * h + 2 * W.acc * Math.abs(d)) - h);
      T.vel += Math.max(-W.acc * dt, Math.min(W.acc * dt, v - T.vel));
      const next = T.at + T.vel * dt;
      if (d === 0 || (next - want) * Math.sign(d) >= 0) { T.at = want; T.vel = 0; } else T.at = next;
      return T.at;
    }
function cabTip(T, name, dt, x, y, z) {
      const o = T.ctl[name]; if (!o || !o.userData.restQuaternion) return;
      const L = T.lever[name] || (T.lever[name] = { x: 0, y: 0, z: 0 }), k = 1 - Math.exp(-9 * dt), lim = a => Math.max(-0.3, Math.min(0.3, a || 0));
      L.x += (lim(x) - L.x) * k; L.y += ((y || 0) - L.y) * k; L.z += (lim(z) - L.z) * k;
      o.quaternion.copy(o.userData.restQuaternion).multiply(_cwQ.setFromEuler(_cwE.set(L.x, L.y, L.z)));
    }
// How fast a part of the machine moves, as a share of its full pace (-1 to 1)
function cabPace(T, key, at, full, dt) {
      const R = T.was || (T.was = {}), was = R[key]; R[key] = at;
      return was === undefined || !(dt > 0) || !Number.isFinite(at) ? 0 : Math.max(-1, Math.min(1, (at - was) / dt / full));
    }
// The forklift's two levers by the mast's own moves, and his hand over to the one that works (at rest on the lift lever; js/kelo-cab.js C.mast)
// Which way what he holds there runs, in the world: the lever up through his fist, the rim round the wheel (js/kelo-clips.js keloClipRideReach, js/kelo-ik.js:
// his fist turns to it and shuts on it. His fingers stood open beside both)
function cabAlongLever(o, out) { return out.copy(o.position).normalize().transformDirection(o.parent.matrixWorld); }
function cabAlongRim(o, out) { return out.crossVectors(o.userData.rimAxis, o.position).normalize().transformDirection(o.parent.matrixWorld); }
function cabMastHand(T, u, dt, riding) {
      const M = T.C && T.C.mast; if (!M) return;
      const on = riding ? 1 : 0, up = u.carriage ? cabPace(T, 'mastLift', u.carriage.position.y, 0.28, dt) * on : 0, tip = u.mast ? cabPace(T, 'mastTilt', u.mast.rotation.z, 0.11, dt) * on : 0;
      cabTip(T, 'lift', dt, 0, 0, 0.24 * up); cabTip(T, 'tilt', dt, 0, 0, 0.24 * tip);
      const want = Math.abs(tip) > 0.08 && Math.abs(up) < 0.08 ? 1 : Math.abs(up) > 0.08 || !on ? 0 : M.want || 0; M.want = want;
      M.k = M.k === undefined ? want : M.k + Math.max(-dt / 0.3, Math.min(dt / 0.3, want - M.k));
      const h = T.C.hand.l, k = M.k * M.k * (3 - 2 * M.k); if (!h || h.parent !== T.ctl.lift) return;
      h.userData.along = cabAlongLever; if (T.one) { T.one.o.userData.along = cabAlongRim; T.one.o.userData.rimAxis = T.on.ax; }
      h.position.copy(M.lift.position); if (k > 0) { T.ctl.lift.updateWorldMatrix(true, false); M.tilt.updateWorldMatrix(true, false); h.position.lerp(T.ctl.lift.worldToLocal(M.tilt.getWorldPosition(_cwV)), k); }
    }
// Joysticks, levers and handlebars (x forward, y up, z to his right: +z tips one back, +x to his right)
function cabLevers(T, v, m, rs, dt, riding) {
      const c = T.ctl, u = m.userData, on = riding ? 1 : 0, P = (k, at, full) => cabPace(T, k, at, full, dt) * on;
      if (c.handlebar) cabTip(T, 'handlebar', dt, 0, v.kind === 'snowmobile' ? rs.steer * 0.5 : rs.steer, 0);
      if (c.joy_L && c.joy_R) {
        const r = k => u[k] && u[k].isObject3D ? u[k].rotation : null, h = r('house'), b = r('boom'), s = r('stick'), t = r('bucket');
        cabTip(T, 'joy_L', dt, h ? -0.25 * P('house', h.y, 1.2) : 0, 0, s ? -0.25 * P('stick', s.z, 1) : 0);
        cabTip(T, 'joy_R', dt, t ? 0.25 * P('bucket', t.z, 1.6) : 0, 0, b ? 0.25 * P('boom', b.z, 0.8) : 0);
        // (a track each: the outer one faster in a turn)
        const go = Math.max(-1, Math.min(1, rs.speed / 1.5)) * on, turn = rs.steer * 0.6 * on;
        cabTip(T, 'travel_L', dt, 0, 0, -0.2 * (go - turn)); cabTip(T, 'travel_R', dt, 0, 0, -0.2 * (go + turn));
      }
      if (c.steer) {
        const b = u.blade && u.blade.isObject3D ? u.blade : null;
        cabTip(T, 'steer', dt, -0.5 * rs.steer * on, 0, Math.abs(rs.speed) > 0.05 ? -0.15 * Math.sign(rs.speed) * on : 0);
        if (b) cabTip(T, 'blade', dt, 0.2 * P('tilt', b.rotation.x, 0.4), 0, 0.22 * (P('lift', b.rotation.z, 0.4) + P('liftY', b.position.y, 0.4)));
      }
      if (c.cyclic) {
        const yaw = m.rotation.y, d = T.yaw === undefined ? 0 : Math.atan2(Math.sin(yaw - T.yaw), Math.cos(yaw - T.yaw)) / dt; T.yaw = yaw;
        cabTip(T, 'cyclic', dt, -0.05 * d * Math.abs(rs.speed) * on, 0, (-0.012 * rs.speed - 0.04 * rs.acc) * on);
        cabTip(T, 'collective', dt, 0, 0, 0.16 * P('alt', u.alt || 0, 3));
      }
      if (c.blast_valve) cabTip(T, 'blast_valve', dt, 0, 0, 0.1 * (u.burn || 0) * on);   // (its long pull: 13 cm at the grip)
    }
function cabControlsFrame(v, m, rs, dt, riding) {
      const T = cabSteerOf(m, rs), W = rs.wheelAt || (rs.wheelAt = { at: 0, vel: 0 }), was = W.at, at = cabWheelSlew(W, (rs.steer || 0) * CAB_WHEEL.ratio, dt), d = at - was;
      if (T.wheel) cabWheelTurn(T.wheel, at);
      T.drawn.forEach(w => cabWheelTurn(w, at));
      if (T.grips) {
        cabHandsStep(T.hands, d, dt);
        for (const g of T.grips) {
          const H = T.hands[g.s];
          g.o.position.copy(g.at).applyAxisAngle(T.on.ax, H.a - at).addScaledVector(T.on.ax, (H.off || 0) * T.lift);
        }
      }
      if (T.one) T.one.o.position.copy(T.one.at).applyAxisAngle(T.on.ax, Math.max(-CAB_WHEEL.most, Math.min(CAB_WHEEL.most, at)) - at);   // (round with the rim as far as his arm goes, then the rim slides through it)
      cabMastHand(T, m.userData, dt, riding);
      cabLevers(T, v, m, rs, dt, riding);
      rs.ctlRest = !riding && !rs.steer && !at && (!T.grips || (!T.hands.l.go && !T.hands.r.go && Math.abs(T.hands.l.a) < 0.11 && Math.abs(T.hands.r.a) < 0.11)) && Object.values(T.lever).every(L => Math.abs(L.x) + Math.abs(L.y) + Math.abs(L.z) < 1e-3);
    }
