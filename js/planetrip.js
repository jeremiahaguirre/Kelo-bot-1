// Kelo-bot-1 — js/planetrip.js
// Loaded after planetrailer.js. The trips his airplane makes with its wings off (PLANE-1): the hangar's own crane takes them off and holds
// them while he pulls the pins, sets them on padded stands, later into the trailer's racks; the reverse where it arrives.
// state.planeTrip.wings: where each wing is: 'on' the airplane, on a stand ('stand:ws', 'stand:north') or on the 'trailer'. It is written
// down when the crane has let go of it, so a reload finds it where it last stood.
//   planeTripDress()           every frame: each wing hangs where the state says (what the crane has now is its own: planeCrane.wing)
//   planeWingOff(H, n)         one wing from the airplane to its stand; planeWingFit(H, n) the same way back
// Metres in the airplane's own frame (x forward, y up, z to its right), units in the world.

const PLANE_WING = { lead: [0.80, 1.655], mid: 2.627, hold: [0.125, 1.65, 2.55] };   // its leading edge (x, the middle of its thickness), half way along; the slings' middle
const PLANE_STAND = { edge: 0.60, side: 5.5 };                                      // the leading edge on a stand (metres); units from the middle of the bay
// The two hangars: the crane, the lane the airplane and the trailer go in and out on, where the stands are along it
const PLANE_HALLS = {
  ws: { rig: 'hangar20T', out: 1, standZ: -16.6, lane: () => workshopAssemblyBay(1).x },
  north: { rig: 'north20T', out: -1, standZ: -129, lane: () => NORTH_HANGAR.x + 14.5 }
};
const planeCrane = { wing: null, stands: {}, slings: null, at: new WeakMap() };

// Turned as the trailer and the stands hold it: yaw (k1) brings its length along the airplane, tilt (k2) its leading edge down. Its underside looks out, its tip forward
function planeWingTurn(n, k1, k2) {
      const s = n === 'L' ? -1 : 1, Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
      return new THREE.Quaternion().setFromAxisAngle(Y, s * k1 * Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -k2 * Math.PI / 2));
    }
function planeWingEdgeAt(n, x, y, z) {
      const s = n === 'L' ? -1 : 1, q = planeWingTurn(n, 1, 1);
      return { p: new THREE.Vector3(x, y, z).sub(new THREE.Vector3(...PLANE_WING.lead, s * PLANE_WING.mid).applyQuaternion(q)), q };
    }
function planeWingOnTrailer(n) { const T = PLANE_TRAILER; return planeWingEdgeAt(n, T.wingX, T.wingY, (n === 'L' ? -1 : 1) * T.wingZ); }
function planeWingHold(n) { return new THREE.Vector3(PLANE_WING.hold[0], PLANE_WING.hold[1], (n === 'L' ? -1 : 1) * PLANE_WING.hold[2]); }

function planeTripNow() {
      const t = state.planeTrip = state.planeTrip && typeof state.planeTrip === 'object' ? state.planeTrip : {};
      t.wings = t.wings || { L: 'on', R: 'on' };
      return t;
    }
function planeTripV() { const b = typeof builtAirplane === 'function' ? builtAirplane() : null; return b ? b.v : null; }
// The airplane's own model inside its vehicle (the one with the wings)
function planeRoot(v) {
      const m = v && vehicleMeshes[v.id]; if (!m) return null;
      if (!planeCrane.at.has(m)) { let r = null; m.traverse(o => { if (o.userData.wings) r = o; }); if (!r) return null; planeCrane.at.set(m, r); }
      return planeCrane.at.get(m);
    }

// --- The stands: a pair in each hangar once he has the aircraft trailer they came with
function planeWingStandModel() {
      const b = group(), U = 1.6, y = 0xf2b705, box = (w, h, d, x, py, z, c = y) => b.add(at(mesh(new THREE.BoxGeometry(w * U, h * U, d * U), c), x * U, py * U, z * U));
      [-0.48, 0.48].forEach(z => box(3.5, 0.04, 0.04, 0, 0.19, z));
      [-1.585, 1.585].forEach(x => { box(0.05, 0.04, 0.94, x, 0.19, 0); [-0.32, 0.32].forEach(z => box(0.04, 1.15, 0.04, x, 0.785, z)); box(0.18, 0.06, 0.28, x, 0.56, 0, 0x20242a); });
      return miniature(b, {});
    }
if (typeof vglbWrapBuilder === 'function') planeWingStandModel = vglbWrapBuilder(planeWingStandModel, () => 'wingstand.glb');
function planeStandAt(H, n) {
      const h = PLANE_HALLS[H], s = n === 'L' ? -1 : 1, b = -h.out * Math.PI / 2;   // (nose out of the door; its right is (sin b, cos b))
      return { x: h.lane() + Math.sin(b) * s * PLANE_STAND.side, z: h.standZ, b };
    }
function planeStand(H, n) {
      const key = H + n;
      if (!planeCrane.stands[key]) {
        const g = new THREE.Group(), m = planeWingStandModel(), P = planeStandAt(H, n);
        m.scale.multiplyScalar(1 / (m.userData.mini || m).getWorldScale(new THREE.Vector3()).x);   // (a builder hands out a miniature)
        g.add(m); g.name = `wing stand ${H} ${n}`;
        g.position.set(P.x, H === 'ws' ? WORKSHOP_PAD_Y + 0.12 : getIslandGroundHeight(P.x, P.z), P.z); g.rotation.y = P.b; scene.add(g); g.updateMatrixWorld(true);
        planeCrane.stands[key] = g;
      }
      return planeCrane.stands[key];
    }
// Where a wing is in the world when it stands there (its frame's origin and turn)
function planeWingOnStand(H, n) {
      const g = planeStand(H, n), e = planeWingEdgeAt(n, 0, PLANE_STAND.edge, 0);
      return { p: e.p.multiplyScalar(1.6).applyQuaternion(g.quaternion).add(g.position), q: g.quaternion.clone().multiply(e.q) };
    }

// --- Each wing where the state says
function planeWingHang(wing, parent, p, q, scale, fold) {
      if (wing.parent !== parent) parent.add(wing);
      wing.position.copy(p); wing.quaternion.copy(q); wing.scale.setScalar(scale);
      if ((wing.userData.fold || 0) !== fold) ultralightFoldStruts(wing, fold);
    }
const planeNil = typeof THREE !== 'undefined' ? { p: new THREE.Vector3(), q: new THREE.Quaternion() } : null;
function planeTripDress() {
      const t = state.planeTrip; if (!t || !t.wings) return;
      const v = planeTripV(), root = planeRoot(v); if (!root) return;
      for (const n of ['L', 'R']) {
        const w = root.userData.wings[n], at = t.wings[n] || 'on';
        if (planeCrane.wing === n) continue;
        const key = `${at}|${root.uuid}`; if (w.userData.hung === key && w.parent) continue;
        if (at === 'on') planeWingHang(w, root, planeNil.p, planeNil.q, 1, 0);
        else if (at === 'trailer') {
          const tr = trailerFor('airplane'), m = tr && vehicleMeshes[tr.id]; if (!m || !m.userData.mini) continue;
          const P = planeWingOnTrailer(n); planeWingHang(w, m.userData.mini, P.p.multiplyScalar(1.6), P.q, 1.6, 1);
        } else { const P = planeWingOnStand(at.slice(6), n); planeWingHang(w, scene, P.p, P.q, 1.6, 1); }
        w.userData.hung = key; if (v) delete vsShapes[v.id];
      }
    }
if (typeof updateVehicles === 'function') {
  const updateVehiclesBeforePlaneTrip = updateVehicles;
  updateVehicles = function (t) { updateVehiclesBeforePlaneTrip(t); try { planeTripDress(); } catch (e) { /* never break the frame */ } };
}

// --- The crane with a wing in its slings
const PLANE_SLING = 2.6;   // units from the hook to the middle of the wing
const PLANE_BANDS = [[0.84, 1.655], [0.35, 1.545], [-0.30, 1.545], [-0.90, 1.585]];   // round it: over the leading edge, along the underside, up behind the flaperon
function planeSlingsDraw(wing) {
      if (!planeCrane.slings) {
        const g = planeCrane.slings = new THREE.Group(); g.name = 'wing slings';
        for (let i = 0; i < 10; i++) { const r = mesh(new THREE.BoxGeometry(0.075, 1, 0.012), 0x1f6fb2, { roughness: 0.9 }); g.add(r); }
        scene.add(g);
      }
      const g = planeCrane.slings; g.visible = Boolean(wing); if (!wing) return;
      wing.updateMatrixWorld(true);
      const rig = planeCrane.rig, s = wing.name === 'wing_L' ? -1 : 1, top = rig.block.getWorldPosition(new THREE.Vector3()); top.y -= rig.blockH;
      const along = new THREE.Vector3(0, 0, 1).transformDirection(wing.matrixWorld), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4();
      let i = 0;
      for (const z of [1.35, 3.75]) {
        const L = [top, ...PLANE_BANDS.map(([x, y]) => wing.localToWorld(new THREE.Vector3(x, y, s * z))), top];
        for (let k = 0; k < 5; k++, i++) {
          const a = L[k], c = L[k + 1], d = c.clone().sub(a), len = d.length(), o = g.children[i]; d.divideScalar(len || 1);
          const x = along.clone().addScaledVector(d, -along.dot(d)).normalize();
          o.position.copy(a).add(c).multiplyScalar(0.5); o.scale.y = len; o.quaternion.setFromRotationMatrix(m.makeBasis(x, d, x.clone().cross(d)));
        }
      }
    }
// The crane goes to { b, t, d } at its own speeds; each(k) as it moves
async function planeCraneGo(rig, to, each) {
      if (!rig.operator) return false;
      const from = { ...rig.pose }, end = wsCraneClamp(rig, { ...from, ...to });
      if (['b', 't', 'd'].some(a => to[a] !== undefined && Math.abs(end[a] - to[a]) > 0.05)) return false;   // (it does not reach there)
      const secs = Math.max(0.05, ...['b', 't', 'd'].map(a => Math.abs(end[a] - from[a]) / WS_CRANE_SPEED[a]));
      await keloTween(secs * 1000, k => { const e = k * k * (3 - 2 * k); ['b', 't', 'd'].forEach(a => { rig.pose[a] = from[a] + (end[a] - from[a]) * e; }); wsCraneApply(rig); if (each) each(e); });
      return true;
    }
// Hands on a point of the airplane while he works there: he walks to `spot`, looks at it, reaches. at(): the point in the world
async function planeWorkAt(spot, at, ms, say, low = false, during = null) {
      if (say) { state.speechBubble = say; renderAllUI(); }
      if (!(await keloGoTo(spot, 30000, 3))) return false;
      const p = at(), ry = Math.atan2(p.x - spot.x, p.z - spot.z), r0 = state.botRotY, d = Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0));
      await keloTween(Math.max(150, Math.abs(d) * 350), k => { state.botRotY = r0 + d * k; });
      if (low) state.microPose = 'strap_low';
      const fn = () => ({ l: null, r: at() }); setKeloReach(fn, ms + 5000);
      await sleepPace(500);
      if (during) await keloTween(ms, during); else await sleepPace(ms);
      planeCrane.gap = planeHandGap(at());
      clearKeloReach(fn); if (low) state.microPose = 'normal';
      return true;
    }
function planeHandGap(p) {   // (metres from the nearer hand to where it works: the live check reads it)
      if (typeof keloPalmLocal !== 'function' || !keloRightHand) return null;
      keloGroup.updateMatrixWorld(true);
      return Math.min(...[keloLeftHand, keloRightHand].map(h => keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())).distanceTo(p))) / 1.6;
    }
// A point of the airplane's frame (metres) in the world; the same on the ground
function planePoint(root, x, y, z) { root.updateMatrixWorld(true); return root.localToWorld(new THREE.Vector3(x, y, z)); }
function planeSpot(root, x, z) { const p = planePoint(root, x, 0, z); return { x: p.x, z: p.z }; }

async function planeTakeCrane(H) {
      const rig = planeCrane.rig = wsCraneRigs[PLANE_HALLS[H].rig];
      if (rig.operator) return rig;
      state.moodEmoji = '🏗️'; state.moodTitle = 'At the hangar crane'; state.speechBubble = 'Remote out of its holder. The crane is mine.'; renderAllUI();
      const s = rig.remote.stand, p = rig.parent.localToWorld(new THREE.Vector3(s.x, 0, s.z));
      if (!(await keloGoTo({ x: p.x, z: p.z }, 40000))) return null;
      await wsCraneTakeRemote(rig);
      return rig;
    }
async function planeReturnCrane() {
      const rig = planeCrane.rig; if (!rig || !rig.operator) return;
      await planeCraneGo(rig, { d: rig.park.d });
      const s = rig.remote.stand, p = rig.parent.localToWorld(new THREE.Vector3(s.x, 0, s.z));
      await keloGoTo({ x: p.x, z: p.z }, 40000);
      await wsCraneReturnRemote(rig);
    }

// The way of a wing between the airplane (k 0) and its stand (k 1): out of its fork, up, over and round, tilted, down. [{ p: the middle of the wing, k1, k2 }]
function planeWingWay(H, n, root) {
      const b = planeStandAt(H, n).b, s = n === 'L' ? -1 : 1, side = new THREE.Vector3(Math.sin(b), 0, Math.cos(b)).multiplyScalar(s), up = new THREE.Vector3(0, 1, 0);
      const a = planePoint(root, ...planeWingHold(n).toArray()), S = planeWingOnStand(H, n), e = planeWingHold(n).multiplyScalar(1.6).applyQuaternion(S.q).add(S.p), y = a.y - 1.65 * 1.6 + 5.6;
      const out = a.clone().addScaledVector(side, 0.35);
      return [{ p: a, k1: 0, k2: 0 }, { p: out, k1: 0, k2: 0 }, { p: out.clone().setY(y), k1: 0, k2: 0 }, { p: e.clone().setY(y), k1: 1, k2: 0 }, { p: e.clone().setY(y), k1: 1, k2: 1 }, { p: e.clone(), k1: 1, k2: 1 }].map(w => ({ ...w, p: w.p, b }));
    }
function planeWingPose(wing, n, p, k1, k2, b) {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), b).multiply(planeWingTurn(n, k1, k2));
      wing.quaternion.copy(q); wing.position.copy(planeWingHold(n)).multiplyScalar(-1.6).applyQuaternion(q).add(p); wing.updateMatrixWorld(true);
    }
function planeCraneReaches(rig, way) {
      return way.every(w => { const q = wsCranePoseAt(rig, { x: w.p.x, y: w.p.y + PLANE_SLING, z: w.p.z }), c = wsCraneClamp(rig, q); return ['b', 't', 'd'].every(a => Math.abs(c[a] - q[a]) <= 0.05); });
    }
// The crane carries the wing along that way; false when the crane does not reach a point of it
async function planeWingCarry(rig, wing, n, way) {
      const at = w => wsCranePoseAt(rig, { x: w.p.x, y: w.p.y + PLANE_SLING, z: w.p.z });
      if (!planeCraneReaches(rig, way)) return false;
      for (let i = 1; i < way.length; i++) {
        const A = way[i - 1], B = way[i], a = at(A), c = at(B), far = Math.max(...['b', 't', 'd'].map(q => Math.abs(c[q] - a[q]) / WS_CRANE_SPEED[q])), secs = Math.max(far, Math.abs(B.k1 - A.k1) * 6, Math.abs(B.k2 - A.k2) * 5);
        await keloTween(secs * 1000, k => {
          const e = k * k * (3 - 2 * k), p = A.p.clone().lerp(B.p, e);
          ['b', 't', 'd'].forEach(q => { rig.pose[q] = a[q] + (c[q] - a[q]) * e; }); wsCraneApply(rig);
          planeWingPose(wing, n, p, A.k1 + (B.k1 - A.k1) * e, A.k2 + (B.k2 - A.k2) * e, A.b); planeSlingsDraw(wing);
        });
      }
      return true;
    }
// The hook over a point, then down to it (empty)
async function planeHookTo(rig, p) {
      const q = wsCranePoseAt(rig, { x: p.x, y: p.y + PLANE_SLING, z: p.z });
      return await planeCraneGo(rig, { d: Math.min(rig.pose.d, wsCraneSafeDrop(rig, 0)) }) && await planeCraneGo(rig, { b: q.b, t: q.t }) && await planeCraneGo(rig, { d: q.d });
    }
// A pin of the wing out of its fork (k 0) or home in it (k 1); where it is in the world
function planePin(root, n, i) { return root.userData.controls && root.userData.controls[`pin_${n}${i}`]; }
function planePinAt(pin) { return pin.getWorldPosition(new THREE.Vector3()); }

// His places at the wing root (metres in the airplane's frame, z out to the side): behind the trailing edge, in front of the leading edge
const PLANE_ROOT_SPOTS = { back: [-0.86, 0.66], front: [1.10, 0.68], foot: [-0.40, 0.74] };
async function planePins(root, n, home) {
      const s = n === 'L' ? -1 : 1, spot = k => planeSpot(root, PLANE_ROOT_SPOTS[k][0], s * PLANE_ROOT_SPOTS[k][1]), wing = root.userData.wings[n], gaps = [];
      const work = async (i, where, low, say) => {
        const pin = planePin(root, n, i), x0 = pin ? pin.userData.homeX ?? (pin.userData.homeX = pin.position.x) : 0, away = 0.09;
        const ok = await planeWorkAt(spot(where), () => (pin ? planePinAt(pin) : planePoint(root, 0, 1.6, s * 0.35)), 1400, say, low, k => { if (pin) pin.position.x = x0 + away * (home ? 1 - k : k); });
        gaps.push([i, planeCrane.gap && +planeCrane.gap.toFixed(3)]); return ok;
      };
      const spars = async () => await work(2, 'back', false, home ? 'Rear spar pin in, safety clip on.' : 'Rear spar pin out.') && await work(1, 'front', false, home ? 'Front spar pin in, clipped.' : 'Front spar pin out. The crane has it all now.');
      const struts = async () => await work(4, 'foot', true, home ? 'Rear strut on its lug, pin in.' : 'Pins out of the lift struts.') && await work(3, 'foot', true, home ? 'Front strut too. Clipped, and a tug on both.' : 'And the front one.');
      const fold = async (a, b) => { const hand = () => { const o = wing.userData.struts[1]; return o.localToWorld(new THREE.Vector3(0, -0.6, 0)); }; await planeWorkAt(spot('back'), hand, 1600, a < b ? 'Struts up against the wing, strapped flat.' : 'Struts down again.', false, k => ultralightFoldStruts(wing, a + (b - a) * k * k * (3 - 2 * k))); };
      const lines = () => planeWorkAt(spot('back'), () => planePoint(root, 0.10, 1.61, s * 0.38), 1800, home ? 'Fuel coupling clicked home, lights plugged in, push rod on.' : 'Fuel tap shut, coupling off, plug out, push rod off.');
      const ok = home ? await spars() && (await fold(1, 0), true) && await struts() && await lines() : await lines() && await struts() && (await fold(0, 1), true) && await spars();
      planeCrane.gaps = gaps;
      return ok;
    }

async function planeWingOff(H, n) {
      const v = planeTripV(), root = planeRoot(v), t = planeTripNow(); if (!root || t.wings[n] !== 'on') return Boolean(root);
      const rig = await planeTakeCrane(H); if (!rig) return false;
      const side = n === 'L' ? 'left' : 'right', wing = root.userData.wings[n], way = planeWingWay(H, n, root), s = n === 'L' ? -1 : 1;
      state.moodEmoji = '🏗️'; state.moodTitle = `Taking the ${side} wing off`; state.speechBubble = `Hook over the ${side} wing.`; renderAllUI();
      await keloGoTo(planeSpot(root, -2.0, s * 2.4), 30000);
      if (!planeCraneReaches(rig, way) || !(await planeHookTo(rig, way[0].p))) return false;   // (asked before a pin is out)
      await planeWorkAt(planeSpot(root, -1.35, s * 2.4), () => planePoint(root, -0.86, 1.60, s * 2.4), 2200, 'Two wide slings round it, up to the hook. Snug, no more.');
      planeCrane.wing = n;
      planeSlingsDraw(wing);
      let done = false;
      try {
        if (!(await planePins(root, n, false))) { await planePins(root, n, true); return false; }
        scene.attach(wing); wing.scale.setScalar(1.6); [1, 2, 3, 4].forEach(i => { const p = planePin(root, n, i); if (p) p.position.x = p.userData.homeX; });   // (the pins travel in their own lugs)
        delete vsShapes[v.id];
        await keloGoTo(planeSpot(root, -3.2, s * 1.6), 30000);
        state.speechBubble = 'Up she goes, slowly. Round... and over to its stand.'; renderAllUI();
        done = await planeWingCarry(rig, wing, n, way);
      } finally {
        if (done) t.wings[n] = 'stand:' + H;
        wing.userData.hung = null; planeCrane.wing = null; planeSlingsDraw(null); planeTripDress(); savePersistentBrainState();
      }
      if (done) await planeCraneGo(rig, { d: wsCraneSafeDrop(rig, 0) });
      return done;
    }
async function planeWingFit(H, n) {
      const v = planeTripV(), root = planeRoot(v), t = planeTripNow(); if (!root || t.wings[n] !== 'stand:' + H) return Boolean(root) && t.wings[n] === 'on';
      const rig = await planeTakeCrane(H); if (!rig) return false;
      const side = n === 'L' ? 'left' : 'right', wing = root.userData.wings[n], way = planeWingWay(H, n, root).reverse(), s = n === 'L' ? -1 : 1, g = planeStand(H, n);
      state.moodEmoji = '🏗️'; state.moodTitle = `Putting the ${side} wing on`; renderAllUI();
      if (!planeCraneReaches(rig, way) || !(await planeHookTo(rig, way[0].p))) return false;   // (asked before a pin is out)
      const by = (x, z) => { const p = g.localToWorld(new THREE.Vector3(x * 1.6, 0, z * 1.6)); return { x: p.x, z: p.z }; };
      await planeWorkAt(by(0, s * 0.95), () => g.localToWorld(new THREE.Vector3(0, 1.3 * 1.6, s * 0.10 * 1.6)), 2200, 'Slings round the wing and up to the hook.');
      planeCrane.wing = n;
      let done = false;
      try {
        await keloGoTo(planeSpot(root, -3.2, s * 1.6), 30000);
        done = await planeWingCarry(rig, wing, n, way);
        if (done) { planeWingHang(wing, root, planeNil.p, planeNil.q, 1, 1); done = await planePins(root, n, true); }
      } finally {
        if (done) t.wings[n] = 'on';
        wing.userData.hung = null; planeCrane.wing = null; planeSlingsDraw(null); planeTripDress(); savePersistentBrainState();
      }
      if (done) await planeCraneGo(rig, { d: wsCraneSafeDrop(rig, 0) });
      return done;
    }
