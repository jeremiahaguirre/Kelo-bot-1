// Kelo-bot-1 — js/planetrip.js
// Loaded after planetrailer.js. The trips his airplane makes with its wings off (PLANE-1): the hangar's own crane takes them off and holds
// them while he pulls the pins, sets them on padded stands, later into the trailer's racks; the reverse where it arrives.
// state.planeTrip.wings: where each wing is: 'on' the airplane, on a stand ('stand:ws', 'stand:north') or on the 'trailer'. It is written
// down when the crane has let go of it, so a reload finds it where it last stood.
//   planeTripDress()           every frame: each wing hangs where the state says (what the crane has now is its own: planeCrane.wing)
//   planeWingOff(H, n)         one wing from the airplane to its stand; planeWingFit(H, n) the same way back
// Metres in the airplane's own frame (x forward, y up, z to its right), units in the world.

const PLANE_WING = { lead: [0.80, 1.655], mid: 2.627, hold: [0.125, 1.65, 2.55] };   // its leading edge (x, the middle of its thickness), half way along; the slings' middle
const PLANE_STAND = { edge: 0.60, side: 5.7, top: 1.37 };                                      // the leading edge on a stand (metres); units from the middle of the bay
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

// The fuel line from each wing down to its quick coupling beside the cabin, in his reach (metres, z out): one half hangs on the wing, the other on
// the airplane, so they part where the coupling is. Folded with the struts it lies flat along the wing
const PLANE_HOSE = { at: [-0.02, 1.27, 0.43], top: [-0.02, 1.55, 0.47], body: [-0.08, 1.02, 0.35], loop: [-0.20, 1.55, 0.95, 0.11] };   // (loop: on the rear strut where it is folded up, a webbing pull loop, so long)
function planeHoses(root) {
      if (root.userData.hoses) return; root.userData.hoses = {};
      const V = (x, y, z) => new THREE.Vector3(x, y, z), rubber = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.75 }), brass = new THREE.MeshStandardMaterial({ color: 0xb9975b, roughness: 0.35, metalness: 0.85 });
      const nut = (g, y0, y1, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 10), brass); m.position.y = (y0 + y1) / 2; g.add(m); };
      for (const n of ['L', 'R']) {
        const s = n === 'L' ? -1 : 1, H = PLANE_HOSE, c = V(H.at[0], H.at[1], s * H.at[2]), up = new THREE.Group(), down = new THREE.Group(), t = V(H.top[0], H.top[1], s * H.top[2]), d = c.clone().sub(t), e = V(H.body[0], H.body[1], s * H.body[2]).sub(c);
        up.position.copy(t); down.position.copy(c);
        up.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), d.clone().multiplyScalar(0.5).add(V(0, 0, s * 0.02)), d.clone().add(V(0, 0.03, 0)), d]), 10, 0.0075, 7), rubber));
        const u = new THREE.Group(); u.position.copy(d); up.add(u); nut(u, 0, 0.045, 0.014); nut(down, -0.04, 0, 0.012);
        down.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -0.03, 0), V(0, -0.1, 0), e.clone().multiplyScalar(0.7).add(V(0, -0.02, s * 0.02)), e]), 12, 0.0075, 7), rubber));
        up.name = 'fuel line ' + n; root.userData.wings[n].add(up); root.add(down); root.userData.hoses[n] = up; up.userData.s = s;
        // the pull loop of the rear strut: it hangs from it, however the strut stands
        const W = root.userData.wings[n], o = W.userData.struts[1], f = W.userData.fold || 0, g = new THREE.Group(), L = H.loop[3];
        ultralightFoldStruts(W, 1); g.position.copy(V(H.loop[0], H.loop[1], s * H.loop[2]).applyMatrix4(o.matrix.clone().invert())); g.position.x = g.position.z = 0; ultralightFoldStruts(W, f);
        [-1, 1].forEach(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, L, 0.025), rubber); m.position.set(k * 0.022, -L / 2, 0); g.add(m); }); const m = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.004, 0.025), rubber); m.position.y = -L; g.add(m);
        o.add(g); up.userData.loop = g;
      }
    }
function planeHoseFold(root) { const H = root.userData.hoses; if (H) for (const n of ['L', 'R']) { const r = -H[n].userData.s * (root.userData.wings[n].userData.fold || 0) * 1.5; if (H[n].rotation.x !== r) H[n].rotation.x = r; const g = H[n].userData.loop; g.quaternion.copy(g.parent.quaternion).invert(); } }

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
        g.position.set(P.x, WORKSHOP_PAD_Y + 0.12, P.z); g.rotation.y = P.b; scene.add(g); g.updateMatrixWorld(true);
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
      const v = planeTripV(), root = planeRoot(v); if (!root) return;
      planeHoses(root); planeHoseFold(root);
      const t = state.planeTrip; if (!t || !t.wings) return;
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
  updateVehicles = function (t) { updateVehiclesBeforePlaneTrip(t); try { planeTripDress(); planeStoolFrame(); } catch (e) { /* never break the frame */ } };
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
      setKeloReach(planeRemoteHands, 120000);
      const secs = Math.max(0.05, ...['b', 't', 'd'].map(a => Math.abs(end[a] - from[a]) / WS_CRANE_SPEED[a]));
      await keloTween(secs * 1000, k => { const e = k * k * (3 - 2 * k); ['b', 't', 'd'].forEach(a => { rig.pose[a] = from[a] + (end[a] - from[a]) * e; }); wsCraneApply(rig); if (each) each(e); });
      clearKeloReach(planeRemoteHands);
      return true;
    }
// To a spot: he walks there; the last metre, or a side step at the wing, in small steps (keloGoTo puts him there at once)
async function planeStepTo(spot) {
      const far = () => Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z);
      if (far() > 1.0 && !(await keloGoTo(spot, 30000, 3))) return false;
      const d = far(), a = { ...state.botPos }; if (d < 0.01) return true;
      await keloTween(Math.max(120, d * 560), k => { const e = k * k * (3 - 2 * k); state.botPos = { x: a.x + (spot.x - a.x) * e, z: a.z + (spot.z - a.z) * e }; state.targetPos = { ...state.botPos }; });
      return true;
    }
// Hands on a point of the airplane while he works there: he walks to `spot`, looks at it, reaches. at(): the point in the world
async function planeWorkAt(spot, at, ms, say, low = false, during = null) {
      if (say) { state.speechBubble = say; renderAllUI(); }
      if (!(await planeStepTo(spot))) return false;
      const p = at(), ry = Math.atan2(p.x - spot.x, p.z - spot.z), r0 = state.botRotY, d = Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0));
      await keloTween(Math.max(150, Math.abs(d) * 350), k => { state.botRotY = r0 + d * k; });
      if (low === 'duck') planeDuck.on = true; else if (low) state.microPose = 'strap_low';
      // (a job that ended just before may let go of his hands or turn him: every frame they are where he works)
      const fn = () => (planeCrane.hand === 'l' ? { l: at(), r: null } : { l: null, r: at() }), face = () => { if (keloReach.fn !== fn) setKeloReach(fn, ms + 12000); planeStay(spot); const e = Math.atan2(Math.sin(ry - state.botRotY), Math.cos(ry - state.botRotY)); if (Math.abs(e) > 0.05) { (planeCrane.turned = planeCrane.turned || []).push([say, +e.toFixed(2)]); state.botRotY = ry; } }; setKeloReach(fn, ms + 12000);
      await planeHandThere(at, face);
      await keloTween(ms, k => { face(); if (during) during(k); });
      planeCrane.gap = planeHandGap(at());
      clearKeloReach(fn); if (low === 'duck') planeDuck.on = false; else if (low) state.microPose = 'normal';
      return true;
    }
// He stays where he works (the end of a walk may still take him along: 0.59 m off at the first job, live), in small steps
function planeStay(spot) {
      const dx = spot.x - state.botPos.x, dz = spot.z - state.botPos.z, d = Math.hypot(dx, dz); if (d < 0.005) return;
      const k = Math.min(1, 0.06 / d); state.botPos = { x: state.botPos.x + dx * k, z: state.botPos.z + dz * k }; state.targetPos = { ...state.botPos };
    }
// Nothing moves before his hand is on it (at few frames a second it is longer on its way): until it is there, or comes no closer for half a second
async function planeHandThere(at, each = null) {
      let best = Infinity, still = 0, was = performance.now(); const t0 = was;
      while (performance.now() - t0 < 6000) {
        await keloNextFrame(); if (each) each(); const now = performance.now(), g = planeHandGap(at()); if (g === null) return;
        if (g < best - 0.004) { best = g; still = 0; } else if (keloIK.reachWR > 0.97 || keloIK.reachWL > 0.97 || now - t0 > 4000) still += Math.min(100, now - was);   // (his arm on its way first)
        was = now; if (now - t0 > 350 && (g < 0.05 || still > 500)) return;
      }
    }
// Under the wing he stands with his knees bent: the top of him stays 5 cm under it
const planeDuck = { on: false, k: 0, down: 0.115 * 1.6 };
if (typeof keloApplyIK === 'function') {
  const keloApplyIKBeforePlane = keloApplyIK;
  keloApplyIK = function (...a) {
    planeDuck.k += ((planeDuck.on ? 1 : 0) - planeDuck.k) * 0.12; if (planeDuck.k < 0.004 && !planeDuck.on) planeDuck.k = 0;
    if (planeDuck.k && keloGroup) { const d = planeDuck.down * planeDuck.k; keloSquat(d); keloGroup.position.y -= d; }
    return keloApplyIKBeforePlane.apply(this, a);
  };
}
function planeHandGap(p) {   // (metres from the nearer hand to where it works: the live check reads it)
      if (typeof keloPalmLocal !== 'function' || !keloRightHand) return null;
      keloGroup.updateMatrixWorld(true);
      return Math.min(...[keloLeftHand, keloRightHand].map(h => keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())).distanceTo(p))) / 1.6;
    }
// A point of the airplane's frame (metres) in the world; the same on the ground
function planePoint(root, x, y, z) { root.updateMatrixWorld(true); return root.localToWorld(new THREE.Vector3(x, y, z)); }
function planeSpot(root, x, z) { const p = planePoint(root, x, 0, z); return { x: p.x, z: p.z }; }

// --- The step stool: the spar pins sit 1.64 m up, 10 to 15 cm past his reach from the floor. One step of 25 cm, kept by the left stand of
// each hangar; he carries it by the hand hole in its top, hanging at his side, sets it down, steps up, and takes it along again.
const PLANE_STOOL = { up: 0.25 * 1.6, w: 0.20 * 1.6, d: 0.15 * 1.6, ramp: 0.22, hole: [0.173 * 1.6, 0.245 * 1.6] };
function planeStoolModel() {
      const b = group(), U = 1.6; b.add(at(mesh(new THREE.BoxGeometry(0.4 * U, 0.03 * U, 0.3 * U), 0xf2b705), 0, 0.235 * U, 0));
      [-1, 1].forEach(x => [-1, 1].forEach(z => b.add(at(mesh(new THREE.BoxGeometry(0.022 * U, 0.23 * U, 0.022 * U), 0xf2b705), x * 0.19 * U, 0.115 * U, z * 0.14 * U))));
      return miniature(b, {});
    }
if (typeof vglbWrapBuilder === 'function') planeStoolModel = vglbWrapBuilder(planeStoolModel, () => 'stepstool.glb');
const planeStools = {};   // hall -> { g, H, held, on (it stands there, he may step on it) }
function planeStool(H) {
      if (!planeStools[H]) {
        const g = new THREE.Group(), m = planeStoolModel(), P = planeStandAt(H, 'L'), h = PLANE_HALLS[H];
        m.scale.multiplyScalar(1 / (m.userData.mini || m).getWorldScale(new THREE.Vector3()).x);
        g.add(m); g.name = 'step stool ' + H; scene.add(g);
        const y = WORKSHOP_PAD_Y + 0.12;
        const s = planeStools[H] = { g, H, held: false, on: true, home: { x: P.x, z: P.z - h.out * 3.7, y, r: 0 } };
        g.position.set(s.home.x, y, s.home.z);
      }
      return planeStools[H];
    }
// How far a point is raised by a stool that stands there: its top, and a slope of a hand's width round it (his step up onto it)
function planeStoolRise(x, z) {
      let up = 0;
      for (const k in planeStools) {
        const s = planeStools[k]; if (!s.on) continue; const p = s.g.position, dx = x - p.x, dz = z - p.z; if (Math.abs(dx) > 0.7 || Math.abs(dz) > 0.7) continue;
        const c = Math.cos(s.g.rotation.y), n = Math.sin(s.g.rotation.y), out = Math.max(Math.abs(dx * c - dz * n) - PLANE_STOOL.w, Math.abs(dx * n + dz * c) - PLANE_STOOL.d);
        up = Math.max(up, PLANE_STOOL.up * Math.max(0, Math.min(1, 1 - out / PLANE_STOOL.ramp)));
      }
      return up;
    }
if (typeof keloFloorAt === 'function') { const planeFloorBase = keloFloorAt; keloFloorAt = function (x, z) { const y = planeFloorBase(x, z), up = planeStoolRise(x, z); return up > 0 ? y + up : y; }; }
// Hanging from his right hand by the hole, its top against his leg's outside
const planeHoldV = { a: null, b: null };
function planeStoolHeldPose() {
      const V = planeHoldV; V.a = V.a || new THREE.Vector3(); V.b = V.b || new THREE.Vector3();
      keloGroup.updateMatrixWorld(true);
      const p = keloGroup.localToWorld(keloPalmLocal(keloRightHand, V.a)), ry = state.botRotY, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + Math.PI / 2, Math.PI / 2, 'YXZ'));
      const o = V.b.set(PLANE_STOOL.hole[0], PLANE_STOOL.hole[1], 0).applyQuaternion(q);
      return { p: p.clone().sub(o), q };
    }
function planeStoolFrame() {
      for (const k in planeStools) { const s = planeStools[k]; if (s.held && keloGroup && keloRightHand) { const P = planeStoolHeldPose(); s.g.position.copy(P.p); s.g.quaternion.copy(P.q); } }
    }
function planeStoolGrip(s) { s.g.updateMatrixWorld(true); return s.g.localToWorld(new THREE.Vector3(PLANE_STOOL.hole[0], PLANE_STOOL.hole[1], 0)); }
// Down onto the floor at p, turned r (he stands beside it), or up from there (back: true)
async function planeStoolSet(s, p, r) {
      state.microPose = 'strap_low'; const from = planeStoolHeldPose(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r), to = new THREE.Vector3(p.x, p.y, p.z);
      s.held = false; const fn = () => ({ l: null, r: planeStoolGrip(s) }); setKeloReach(fn, 6000);
      await keloTween(1000, k => { const e = k * k * (3 - 2 * k); s.g.position.lerpVectors(from.p, to, e); s.g.quaternion.slerpQuaternions(from.q, q, e); });
      s.g.rotation.set(0, r, 0); s.on = true; clearKeloReach(fn); state.microPose = 'normal';
    }
async function planeStoolTake(s) {
      s.on = false; state.microPose = 'strap_low'; const fn = () => ({ l: null, r: planeStoolGrip(s) }); setKeloReach(fn, 6000);
      await sleepPace(500);
      const p0 = s.g.position.clone(), q0 = s.g.quaternion.clone();
      await keloTween(900, k => { const e = k * k * (3 - 2 * k), P = planeStoolHeldPose(); if (k > 0.35) state.microPose = 'normal'; if (k > 0.6) clearKeloReach(fn); s.g.position.lerpVectors(p0, P.p, e); s.g.quaternion.slerpQuaternions(q0, P.q, e); });
      clearKeloReach(fn); state.microPose = 'normal'; s.held = true;
    }
// He fetches it from where it stands, sets it at `at` (from `from`, beside it) and steps up. planeStoolDown: down again, and it goes along
async function planeStoolUp(H, at, from, r) {
      const s = planeStool(H);
      if (!s.held) {
        const g = s.g.position, d = Math.hypot(state.botPos.x - g.x, state.botPos.z - g.z) || 1, side = { x: g.x + (state.botPos.x - g.x) / d * 0.85, z: g.z + (state.botPos.z - g.z) / d * 0.85 };
        if (!(await planeStepTo(side))) return false;
        await planeFace(g); await planeStoolTake(s);
      }
      if (!(await planeStepTo(from))) return false;
      await planeFace(at); await planeStoolSet(s, { ...at, y: s.home.y }, r);
      return planeStepTo(at);
    }
async function planeStoolDown(H, from) { const s = planeStool(H); await planeStepTo(from); await planeFace(s.g.position); await planeStoolTake(s); return true; }
async function planeStoolHome(H) {
      const s = planeStools[H]; if (!s || !s.held) return;
      const h = s.home; if (!(await planeStepTo({ x: h.x, z: h.z - PLANE_HALLS[H].out * 0.95 }))) { const p = { x: state.botPos.x + Math.sin(state.botRotY) * 0.8, z: state.botPos.z + Math.cos(state.botRotY) * 0.8 }; await planeStoolSet(s, { ...p, y: h.y }, 0); return; }
      await planeFace(h); await planeStoolSet(s, h, h.r);
    }
async function planeFace(p) {
      const r0 = state.botRotY, ry = Math.atan2(p.x - state.botPos.x, p.z - state.botPos.z), d = Math.atan2(Math.sin(ry - r0), Math.cos(ry - r0));
      if (Math.abs(d) > 0.02) await keloTween(Math.max(150, Math.abs(d) * 350), k => { state.botRotY = r0 + d * k; });
    }

// The remote is a belly box: it hangs in front of him on its strap; his hands are on it when he works the crane, and free when they are needed
function planeRemoteWear(rig) {
      const R = rig.remote, o = R && R.inHand; if (!o || !keloGroup || planeCrane.worn === o) return;
      if (carriedObject === o) carriedObject = null;
      keloGroup.add(o); o.position.set(0, 1.02, 0.36); o.rotation.set(0.35, 0, 0); planeCrane.worn = o;
      if (!o.userData.strap) { const m = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 }); [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.015), m); b.position.set(s * 0.2, 0.34, -0.09); b.rotation.set(-0.45, 0, s * 0.12); o.add(b); }); o.userData.strap = true; }
    }
function planeRemoteHands() {
      const o = planeCrane.worn; if (!o || !keloGroup) return null;
      o.updateMatrixWorld(true); return { l: o.localToWorld(new THREE.Vector3(0.18, 0.12, 0)), r: o.localToWorld(new THREE.Vector3(-0.18, 0.12, 0)) };
    }
function planeRemoteTaken(rig) {   // (back in his hands, for the holder)
      const o = planeCrane.worn; if (!o) return; planeCrane.worn = null; clearKeloReach(planeRemoteHands);
      o.children.filter(c => c.geometry && c.geometry.parameters && c.geometry.parameters.depth === 0.015).forEach(c => o.remove(c)); o.userData.strap = false; carriedObject = o;
    }

async function planeTakeCrane(H) {
      const rig = planeCrane.rig = wsCraneRigs[PLANE_HALLS[H].rig];
      if (rig.operator) return rig;
      state.moodEmoji = '🏗️'; state.moodTitle = 'At the hangar crane'; state.speechBubble = 'Remote out of its holder. The crane is mine.'; renderAllUI();
      const s = rig.remote.stand, p = rig.parent.localToWorld(new THREE.Vector3(s.x, 0, s.z));
      if (!(await planeStepTo({ x: p.x, z: p.z }))) return null;
      await wsCraneTakeRemote(rig); planeRemoteWear(rig);
      return rig;
    }
async function planeReturnCrane() {
      const rig = planeCrane.rig; if (!rig || !rig.operator) return;
      await planeCraneGo(rig, { d: rig.park.d });
      const s = rig.remote.stand, p = rig.parent.localToWorld(new THREE.Vector3(s.x, 0, s.z));
      await planeStepTo({ x: p.x, z: p.z });
      planeRemoteTaken(rig); await wsCraneReturnRemote(rig);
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
      setKeloReach(planeRemoteHands, 600000);
      for (let i = 1; i < way.length; i++) {
        const A = way[i - 1], B = way[i], a = at(A), c = at(B), far = Math.max(...['b', 't', 'd'].map(q => Math.abs(c[q] - a[q]) / WS_CRANE_SPEED[q])), secs = Math.max(far, Math.abs(B.k1 - A.k1) * 6, Math.abs(B.k2 - A.k2) * 5);
        await keloTween(secs * 1000, k => {
          const e = k * k * (3 - 2 * k), p = A.p.clone().lerp(B.p, e);
          ['b', 't', 'd'].forEach(q => { rig.pose[q] = a[q] + (c[q] - a[q]) * e; }); wsCraneApply(rig);
          planeWingPose(wing, n, p, A.k1 + (B.k1 - A.k1) * e, A.k2 + (B.k2 - A.k2) * e, A.b); planeSlingsDraw(wing);
        });
      }
      clearKeloReach(planeRemoteHands);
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

// His places at the wing root (metres in the airplane's frame, z out to the side): behind the trailing edge; under the wing at the struts' feet and the
// rear pin's pull handle (ducked: the wing is 1.58 m up, he is 1.64); in front of the leading edge on the stool, and beside it with the stool in his hand
const PLANE_ROOT_SPOTS = { back: [-1.10, 0.66], front: [1.02, 0.50], frontBy: [1.50, 0.82], foot: [-0.40, 0.74], pull: [-0.20, 0.61], fold: [-0.20, 0.95], line: [-0.08, 0.64] };   // (the line once the struts are up: they come down where he stands)
const PLANE_PULL = [0.044, -0.272, 0.046];   // (the grip of the rear pin's handle, from the pin: tools/blender/vehicles/ultralight.py)
async function planePins(root, n, home, H = 'ws') {
      const s = n === 'L' ? -1 : 1, spot = k => planeSpot(root, PLANE_ROOT_SPOTS[k][0], s * PLANE_ROOT_SPOTS[k][1]), wing = root.userData.wings[n], gaps = [];
      planeCrane.hand = n === 'L' ? 'r' : 'l';   // (mirrored: the hand away from the cabin)
      const work = async (i, where, low, say) => {
        const pin = planePin(root, n, i), grip = () => (i === 2 ? pin.localToWorld(new THREE.Vector3(PLANE_PULL[0], PLANE_PULL[1], s * PLANE_PULL[2])) : planePinAt(pin)), x0 = pin ? pin.userData.homeX ?? (pin.userData.homeX = pin.position.x) : 0, away = 0.09;
        const ok = await planeWorkAt(spot(where), () => (pin ? grip() : planePoint(root, 0, 1.6, s * 0.35)), 1400, say, low, k => { if (pin) pin.position.x = x0 + away * (home ? 1 - k : k); });
        gaps.push([i, planeCrane.gap && +planeCrane.gap.toFixed(3)]); return ok;
      };
      const front = async say => { const a = spot('front'), pin = planePinAt(planePin(root, n, 1)), by = spot('frontBy'), up = await planeStoolUp(H, a, by, Math.atan2(pin.x - a.x, pin.z - a.z)), ok = up && await work(1, 'front', false, say); await planeStoolDown(H, by); return ok; };
      const spars = async () => await work(2, 'pull', 'duck', home ? 'Rear spar pin in by its handle, safety clip on.' : 'Rear spar pin out, by its handle.') && await front( home ? 'Front spar pin in, clipped.' : 'Front spar pin out. The crane has it all now.');
      const struts = async () => await work(4, 'foot', true, home ? 'Rear strut on its lug, pin in.' : 'Pins out of the lift struts.') && await work(3, 'foot', true, home ? 'Front strut too. Clipped, and a tug on both.' : 'And the front one.');
      const fold = async (a, b) => { const hand = () => root.userData.hoses[n].userData.loop.localToWorld(new THREE.Vector3(0, -PLANE_HOSE.loop[3], 0)); await planeWorkAt(spot('fold'), hand, 1600, a < b ? 'Struts up against the wing by their loop, strapped flat.' : 'Struts down again.', 'duck', k => { ultralightFoldStruts(wing, a + (b - a) * k * k * (3 - 2 * k)); planeHoseFold(root); }); gaps.push(['fold', planeCrane.gap && +planeCrane.gap.toFixed(3)]); };
      const lines = async () => { const ok = await planeWorkAt(spot('line'), () => planePoint(root, PLANE_HOSE.at[0], PLANE_HOSE.at[1], s * PLANE_HOSE.at[2]), 1800, home ? 'Fuel coupling clicked home, lights plugged in, push rod on.' : 'Fuel tap shut, coupling off, plug out, push rod off.', 'duck'); gaps.push(['lines', planeCrane.gap && +planeCrane.gap.toFixed(3)]); return ok; };
      const ok = home ? await spars() && await lines() && (await fold(1, 0), true) && await struts() : await struts() && (await fold(0, 1), true) && await lines() && await spars();
      planeCrane.gaps = gaps;
      return ok;
    }

async function planeWingOff(H, n) {
      const v = planeTripV(), root = planeRoot(v), t = planeTripNow(); if (!root || t.wings[n] !== 'on') return Boolean(root);
      const rig = await planeTakeCrane(H); if (!rig) return false;
      const side = n === 'L' ? 'left' : 'right', wing = root.userData.wings[n], way = planeWingWay(H, n, root), s = n === 'L' ? -1 : 1;
      state.moodEmoji = '🏗️'; state.moodTitle = `Taking the ${side} wing off`; state.speechBubble = `Hook over the ${side} wing.`; renderAllUI();
      await planeStepTo(planeSpot(root, -2.0, s * 2.4));
      if (!planeCraneReaches(rig, way) || !(await planeHookTo(rig, way[0].p))) return false;   // (asked before a pin is out)
      await planeWorkAt(planeSpot(root, -1.35, s * 2.4), () => planePoint(root, -0.86, 1.60, s * 2.4), 2200, 'Two wide slings round it, up to the hook. Snug, no more.');
      planeCrane.wing = n;
      planeSlingsDraw(wing);
      let done = false;
      try {
        if (!(await planePins(root, n, false, H))) { await planePins(root, n, true, H); return false; }
        scene.attach(wing); wing.scale.setScalar(1.6); [1, 2, 3, 4].forEach(i => { const p = planePin(root, n, i); if (p) p.position.x = p.userData.homeX; });   // (the pins travel in their own lugs)
        delete vsShapes[v.id];
        await planeStoolHome(H);
        await planeStepTo(planeSpot(root, -3.2, s * 1.6));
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
        await planeStepTo(planeSpot(root, -3.2, s * 1.6));
        done = await planeWingCarry(rig, wing, n, way);
        if (done) { planeWingHang(wing, root, planeNil.p, planeNil.q, 1, 1); done = await planePins(root, n, true, H); await planeStoolHome(H); }
      } finally {
        if (done) t.wings[n] = 'on';
        wing.userData.hung = null; planeCrane.wing = null; planeSlingsDraw(null); planeTripDress(); savePersistentBrainState();
      }
      if (done) await planeCraneGo(rig, { d: wsCraneSafeDrop(rig, 0) });
      return done;
    }
