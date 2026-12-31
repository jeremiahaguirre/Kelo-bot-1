// Picking things up and putting them down for real: setCarriedObject() (js/items3d.js) hands over to
// here. Loaded after js/kelo-ik.js; finishKeloPose() calls keloHandoffFrame() after the carried thing
// has been put in his hands.
//
// Picking up: the thing first sits in the world where it is (its own spot on a shelf, a table, or the
// ground in front of him), he bends and reaches for it (the step-1 hand IK goes to its sides), his
// hands close on it at the contact frame of the clip, and only then is it his: it is parented to him
// and eases from where it lay into his hands as he straightens up.
// Putting down: he carries it to the place point (the ground in front of him, a shelf slot, a table),
// lowers it, his hands open at the contact frame, and it is left in the world exactly where it was set.
// It stays there: a place that shows its own model takes it over (opts.placed / opts.real), otherwise
// it lies there until he is well away (then it is tidied away out of sight).
//
// setCarriedObject(obj, holdMs, opts) opts:
//   from: a world point (or Object3D: it is hidden and the carried model takes its place) to pick up from
//   lies: true to take obj itself up from where and how it lies in the world (a tool he laid down, js/jobtools.js)
//   to: a world point (the bottom of the thing goes there) to put down at
//   flat: true with to: a long thing is laid down across in front of him there (its middle on the point), not stood on its end (planks on the bench)
//   floor: how high a long thing is laid down, when that is not his own floor (a surfboard on the water he wades in)
//   way: a world vector: the way it comes off first (a wheel off its hub, straight out from under the fender), or goes on last
//   placed(obj): called at the contact frame with the thing set down; the caller owns it from then on
//   real: true when the place shows its own model at once: the set-down thing is removed at contact
//   stow: true to put it away without setting it down (eaten): it shrinks away in his hands
//   pack: true to put it into the pack on his back: over his shoulder and in at the top of it, let go of there (keloHandoffPack)
// While a hand-off is under way he stands still (keloClipHolds), at most about a second and a half.

const KELO_HANDOFF = {
  reach: 0.7,   // (how far out in front of him, units, his hands take a thing: his arm's length)
  tall: 1.2, tallAhead: 0.8,   // (what stands higher than this from the ground, 75 cm, he takes without bending, and it stands clear of his face)
  contactUp: 0.4, contactUpHeavy: 0.5, contactDown: 0.47, contactUpLow: 0.7, contactDownLow: 0.78, high: 0.55, ghostFar: 14, ghostNear: 8, ghostMs: 180000, ghostMax: 6, settleMs: 2500 };
const keloHand = { up: null, down: null, pack: null, out: null, after: null, ghosts: [], stows: [], waiters: [], placeholder: null, release: null };
const _hoV = new THREE.Vector3(), _hoW = new THREE.Vector3(), _hoBox = new THREE.Box3(), _hoQ = new THREE.Quaternion();
const _hoTri = new THREE.Triangle(), _hoMid = new THREE.Vector3(), _hoL = new THREE.Vector3(), _hoR = new THREE.Vector3(), _hoReach = { l: null, r: null, w: 0 };

// Laid down on their back, never on their strings
const KELO_LIE_BACK = /\b(cello|guitar|violin|viola|double bass|ukulele|banjo|mandolin)s?\b/i;

// Whether he can do it properly now (standing, upright, not riding or asleep). onWay: on foot out of doors counts too, for he stops for it
// (keloClipHolds) and goes on: what he let go of on the way shrank away in his hands (BUG-708)
function keloHandoffCan(onWay = false) {
      if (!keloGroup || !keloGroup.parent || typeof scene === 'undefined' || !scene) return false;
      // (indoors his way is over a frame before he stops counting as walking: what he took just then was in his hands at once)
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active;
      if (state.isWalking && !(trip ? !indoorTrip.path : onWay) || state.riding || state.isSleeping || state.currentLocKey === 'bed' || state.microPose === 'collapsed') return false;
      if (typeof keloOnMovingPlatform === 'function' && keloOnMovingPlatform()) return false;
      return true;
    }
// Inside on a trip with its own reaching pose (a shelf, the PO box): that pose does the bending
function keloHandoffTripPose() { return typeof indoorTrip !== 'undefined' && indoorTrip.active && Boolean(indoorTrip.pose); }
// He stands still while his hands are on their way to the thing, until it has eased all the way into his
// grip (he never walks off with it still on its way from the shelf), and while he sets something down
function keloHandoffBusy() {
      const H = keloHand;
      return Boolean(H.up || H.down || H.pack || H.out);
    }
// Resolves once nothing is being picked up or put down (or after a couple of seconds)
function keloHandoffSettled() {
      if (!keloHand.up && !keloHand.down && !keloHand.pack && !keloHand.out) return Promise.resolve();
      return new Promise(res => {
        keloHand.waiters.push(res);
        setTimeout(res, KELO_HANDOFF.settleMs);
      });
    }

// The thing's own height and how far its origin sits above its bottom (in its own scale, upright)
function keloHandoffMeasure(obj) {
      const u = obj.userData;
      if (u.hoH !== undefined) return u;
      const parent = obj.parent, p = obj.position.clone(), q = obj.quaternion.clone();
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.quaternion.identity();
      obj.updateMatrixWorld(true);
      _hoBox.setFromObject(obj);
      const empty = _hoBox.isEmpty();
      // (both in its own scale, as every use of them multiplies by it: they were not, and at 1.6 his hands were a quarter of its height too high)
      const k = obj.scale.y || 1;
      u.hoH = (empty ? 0.3 : _hoBox.max.y - _hoBox.min.y) / k;
      u.hoBottom = empty ? 0 : _hoBox.min.y / k;
      u.hoW = empty ? 0.3 : Math.max(_hoBox.max.x - _hoBox.min.x, _hoBox.max.z - _hoBox.min.z);
      // (how far its middle is to the side of its origin: a watering can's spout; his hands go to the thing, not to its origin, BUG-173)
      u.hoMid = empty ? null : [(_hoBox.min.x + _hoBox.max.x) / 2 / obj.scale.x, (_hoBox.min.z + _hoBox.max.z) / 2 / obj.scale.z];
      if (u.hoMid && Math.hypot(...u.hoMid) * obj.scale.x < 0.03) u.hoMid = null;
      u.hoLieBack = KELO_LIE_BACK.test(u.itemName || '');
      u.hoBackZ = empty ? 0 : u.hoLieBack ? -_hoBox.min.z : _hoBox.max.z;   // (lying down its front is underneath)
      obj.position.copy(p); obj.quaternion.copy(q);
      if (parent) parent.add(obj);
      return u;
    }

// Something came off it or went back on (a shirt off its hanger): measured anew as he takes it. (The empty hanger was held as if the
// shirt still hung there, 30 cm over his hands)
function keloHandoffForget(obj) { for (const k of ['hoH', 'hoBottom', 'hoW', 'hoMid', 'hoBackZ', 'carrySize', 'carryTurn', 'carryCentre', 'inFist', 'soft', 'bends', 'gripHeight', 'handGrips', 'carryBand']) delete obj.userData[k]; }

// The floor point in front of him (a hand-span ahead), where things are picked up or set down by default
function keloHandoffFront(out, ahead = 0.55) {
      const y = keloGroup.rotation.y, P = keloGroup.position;
      const fy = Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : P.y;
      return out.set(P.x + Math.sin(y) * ahead, fy, P.z + Math.cos(y) * ahead);
    }
const keloHandoffPt = p => p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) ? new THREE.Vector3(p.x, p.y, p.z) : null;
function keloHandoffFloorY() { return Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : keloGroup.position.y; }
function keloHandoffHeavy(obj) {
      const s = typeof keloCarrySize === 'function' && obj.parent === keloGroup ? keloCarrySize(obj) : null;
      const u = keloHandoffMeasure(obj);
      const sx = s ? s.x : u.hoW, sy = s ? s.y : u.hoH * obj.scale.y, sz = s ? s.z : u.hoW;
      return sx * sy * sz > 0.09 || Math.max(sx, sy, sz) > 0.95;
    }

// So low that he has to go right down on his haunches to get his hands to it: something flat, or small, on the ground
// (in a half squat his palms come to about 45 cm)
const keloHandoffUpper = h => (h > 0.6 && h <= KELO_HANDOFF.tall ? Math.max(0.45, Math.min(0.75, 0.58 / h)) : 0);   // (the part of its height, h u now: a printer still grows as it comes out of its box)
function keloHandoffDeep(y, u, obj) { return y + u.hoH * obj.scale.y * 0.45 - keloHandoffFloorY() < 0.42; }

// --- Called by setCarriedObject (js/items3d.js) ---------------------------------------------------------
// old: what he held (null for nothing), obj: what he holds now. Returns true when it took care of
// putting obj in his hands (the caller then doesn't add it to keloGroup).
function keloHandoffSwap(old, obj, opts) {
      opts = opts || {};
      const H = keloHand, can = keloHandoffCan(Boolean(opts.from || opts.lies)), lets = keloHandoffCan(true);
      if (obj && typeof pcCanByHandle === 'function') pcCanByHandle(obj);   // (a watering can by its handle, js/plantcare.js)
      // (measured as it is, before it bends over his hands, js/softness.js: a bent one was set down in the air)
      if (obj && !obj.userData.realModelPending) keloHandoffMeasure(obj);
      // something still on its way into his hands: it never got there
      if (H.up && H.up.obj === old && !H.up.attached) { keloHandoffDrop(H.up); H.up = null; old = null; }
      // (the parcel already in his hand from his PO box becomes the real thing: no reaching for it)
      let inHand = false;
      if (H.placeholder && H.placeholder !== obj) { keloHandoffDispose(H.placeholder); H.placeholder = null; inHand = Boolean(obj); }
      if (old) {
        if (opts.pack && lets && keloHandoffPack(old)) { /* (into his pack) */ }
        else if (opts.stow || opts.pack || !lets) { if (!opts.stow && !opts.pack) H.shrunk = (H.shrunk || 0) + 1; keloHandoffStow(old); }   // (riding, asleep, on a lift: nowhere to set it down; counted)
        else keloHandoffDown(old, opts);
      }
      if (!obj) return false;
      if (opts.fromPack && !inHand && lets && !(typeof keloLongKind === 'function' && keloLongKind(obj))) { H.out = { obj, t: 0 }; return false; }
      if (opts.inHand || inHand || !can) return false;
      keloHandoffUp(obj, opts);
      return true;
    }

function keloHandoffUp(obj, opts) {
      const H = keloHand, u = keloHandoffMeasure(obj);
      let at = null, hide = null;
      if (opts.from && opts.from.isObject3D) {
        hide = opts.from;
        hide.updateMatrixWorld(true);
        _hoBox.setFromObject(hide);
        at = _hoBox.isEmpty() ? hide.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3((_hoBox.min.x + _hoBox.max.x) / 2, _hoBox.min.y, (_hoBox.min.z + _hoBox.max.z) / 2);
      } else {
        at = keloHandoffPt(opts.from) || keloHandoffFront(new THREE.Vector3());
        // (a new thing handed over a counter, not one that lies there: handed as far as he can reach. The fish tacos came 75 cm off, his hands
        // stopped 26 cm short and they went the rest by themselves, BUG-331)
        const P = keloGroup.position, dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz), far = KELO_HANDOFF.reach + 0.02;
        if (opts.from && d > far && d < 2) { at.x = P.x + dx / d * far; at.z = P.z + dz / d * far; }
      }
      const lies = Boolean(opts.lies && obj.parent);
      // (something tall that stands before him is taken where his hands come to it, upright: he bent down for it with his head through it, BUG-746)
      const long1 = !lies && typeof keloLongKind === 'function' && keloLongKind(obj), shape = long1 && !/^(skis|jack)$/.test(long1) ? keloLongShape(obj) : null, tall = !lies && at.y - keloHandoffFloorY() < KELO_HANDOFF.high && Math.max(u.hoH * obj.scale.y, shape ? shape.len * obj.scale.y : 0) > KELO_HANDOFF.tall;
      // (skis and a jackhammer lie there as they are, js/longtools.js keloLongUpright: taken as if they stood, his hands were 62 cm over them)
      // (and what comes up to his thighs stands as far off, he bends over it: a sack of fertilizer was 15 cm in his face)
      if (!lies && !opts.from && (tall || u.hoH * obj.scale.y > 0.7)) keloHandoffFront(at, KELO_HANDOFF.tallAhead);
      // (something wide: its near side clear of him. A dome he had made stood 16 cm in his body)
      if (!lies && !opts.from && !shape && u.hoW / 2 + 0.36 > KELO_HANDOFF.tallAhead) keloHandoffFront(at, Math.min(1.3, u.hoW / 2 + 0.36));
      let stood = null;
      if (lies) {
        scene.attach(obj);
        obj.updateMatrixWorld(true);
        at.y = _hoBox.setFromObject(obj).min.y;
      } else {
        // (in the world where it lies, turned the way he faces, its bottom on the spot)
        scene.add(obj);
        obj.rotation.set(0, 0, 0);   // (measured square to him: a tee off a rail across the shop was held edge on, 30 cm off his hands)
        if (typeof keloCarrySize === 'function' && !obj.userData.realModelPending) { keloCarrySize(obj); keloGrips(obj); }
        obj.rotation.set(0, keloGroup.rotation.y + (obj.userData.carryTurn || 0), 0);
        // (opts.turned: as it lies, eased round into his hands with the lift; a routed sheet flipped 90 degrees in a frame)
        if (opts.turned && hide) opts.from.getWorldQuaternion(obj.quaternion);
        obj.position.set(at.x, at.y - u.hoBottom * obj.scale.y, at.z);
        if (opts.turned && hide) {   // (a tipped one is not on its own foot: right where it lay)
          obj.updateMatrixWorld(true);
          const b = new THREE.Box3().setFromObject(obj);
          if (!b.isEmpty()) obj.position.add(_hoV.set(at.x - (b.min.x + b.max.x) / 2, at.y - b.min.y, at.z - (b.min.z + b.max.z) / 2));
        }
        // (a long tool the way he carries it, js/longtools.js)
        stood = typeof keloLongUpright === 'function' && keloLongKind(obj) ? keloLongUpright(obj) : null;
        if (stood) { obj.rotation.set(0, keloGroup.rotation.y, 0); const yaw = keloGroup.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw); obj.quaternion.multiply(stood.q); obj.position.set(at.x - stood.x * c - stood.z * s, at.y - stood.bottom, at.z + stood.x * s - stood.z * c); }
      }
      if (hide) hide.visible = false;
      const long = lies && typeof keloLongLies === 'function' && keloLongKind(obj) ? keloLongLies(obj) : stood ? keloLongStands(obj) : null;   // (by its handle, js/longtools.js)
      const high = at.y - keloHandoffFloorY() > KELO_HANDOFF.high;
      // (lying on its side: how long it is that way)
      const flat = lies && !long && !high && Math.abs(_hoV.set(0, 1, 0).transformDirection(obj.matrixWorld).y) < 0.5 ? u.hoH * obj.scale.y : 0;
      const heavy = !high && keloHandoffHeavy(obj);
      // (as high as his knee or more, on the ground: he takes it by its upper half in a half squat. Bent right down over it his head was in it, the Mushroom Dome, and
      // by its lower half his hands came 15 cm short, the 3D printer)
      const upper = !high && !tall && !long && !flat && !obj.userData.handBars && keloHandoffUpper(u.hoH * obj.scale.y) > 0;
      const deep = Boolean(lies && long || flat) || !high && !tall && !upper && keloHandoffDeep(at.y, u, obj);
      // (after a put-down still going on, this one waits its turn)
      const delay = H.down ? Math.max(0, H.down.contact - H.down.t + 0.15) : 0;
      H.up = { obj, t: -delay, contact: deep ? KELO_HANDOFF.contactUpLow : high || tall ? KELO_HANDOFF.contactUp : heavy ? KELO_HANDOFF.contactUpHeavy : KELO_HANDOFF.contactUp, attached: false, k: 0, p0: null, q0: null, lies, long, flat, upper,
        clip: keloHandoffTripPose() ? null : deep ? 'pickLow' : high || tall ? 'pickHigh' : heavy ? 'pickUpHeavy' : 'pickUp', started: false, hide, way: opts.way || null };
      // (one that lies turned: his hands to how wide it is before him now, a wheel seen on its edge was 7 cm short of either)
      if (opts.turned && hide) { obj.updateMatrixWorld(true); const b = _hoBox.setFromObject(obj), y = keloGroup.rotation.y; if (!b.isEmpty()) H.up.half = Math.min(0.32, Math.max(0.06, (Math.abs(Math.cos(y)) * (b.max.x - b.min.x) + Math.abs(Math.sin(y)) * (b.max.z - b.min.z)) / 2)); }
    }
// A way in the world, in his own frame
const _hoWay = new THREE.Vector3();
function keloHandoffWay(w) { return _hoWay.copy(w).applyQuaternion(_hoQ.copy(keloGroup.quaternion).invert()).divideScalar(keloGroup.scale.x || 1); }

// Whether it is laid down on its side: a long upright thing on the ground (a pickaxe too: it doesn't stand on its point)
// (what has feet far apart stands on them: an easel was laid flat, through his own legs)
function keloHandoffStands(u, h, obj) { return h > KELO_HANDOFF.tall && u.hoW > 0.75 && h < 3.2 * u.hoW && !(typeof keloLongKind === 'function' && keloLongKind(obj)); }   // (a pickaxe is as wide, and lies)
function keloHandoffDownPlan(obj, opts) {
      const u = keloHandoffMeasure(obj);
      const h = u.hoH * obj.scale.y;
      if (opts.flat) return h > 1.3 * u.hoW;
      if (keloHandoffStands(u, h, obj)) return false;
      return !opts.to && (h > 2.2 * u.hoW || Boolean(typeof keloLongKind === 'function' && keloLongKind(obj) && h > u.hoW));
    }

function keloHandoffDown(obj, opts) {
      const H = keloHand, u = keloHandoffMeasure(obj);
      if (H.down) keloHandoffFinishDown(H.down, true);
      const tall = !opts.to && keloHandoffStands(u, u.hoH * obj.scale.y, obj);
      const to = keloHandoffPt(opts.to) || keloHandoffFront(new THREE.Vector3(), tall ? KELO_HANDOFF.tallAhead : !keloHandoffDownPlan(obj, opts) && u.hoW / 2 + 0.36 > 0.55 ? Math.min(1.3, u.hoW / 2 + 0.36) : undefined);   // (something wide: its near side clear of him, as he takes it)
      const high = to.y - keloHandoffFloorY() > KELO_HANDOFF.high;
      keloGroup.updateMatrixWorld(true);
      keloHandoffHandsLocal(_hoV);
      // a long thing (a shovel, an axe) left on the ground is laid down flat across in front of him
      const lay = keloHandoffDownPlan(obj, opts);
      // (a long tool is held slanted, js/longtools.js: it is set down straight)
      const long = typeof keloLongKind === 'function' && keloLongKind(obj);
      const stood = long && opts.to && !opts.flat && typeof keloLongUpright === 'function' ? keloLongUpright(obj) : null;   // (set down the way he carries it)
      const qEnd = stood ? stood.q : long ? new THREE.Quaternion() : obj.quaternion.clone();
      if (lay) qEnd.setFromEuler(new THREE.Euler(u.hoLieBack ? -Math.PI / 2 : Math.PI / 2, 0, Math.PI / 2, 'YXZ'));
      // (a long tool goes down in his two fists, which stay on its handle all the way: js/longtools.js)
      let lie = null;
      if (!opts.to && long && typeof keloLongLie === 'function' && obj.parent === keloGroup && !keloHandoffTripPose()) {
        const ahead = keloLongFlat(obj) ? 0.95 : 0.6, p = keloGroup.localToWorld(new THREE.Vector3(0, 0, ahead));   // (a surfboard: its rail clear of his toes)
        lie = keloLongLie(obj, ahead, (typeof keloFloorAt === 'function' && !(typeof indoorTrip !== 'undefined' && indoorTrip.active) ? keloFloorAt(p.x, p.z) : Number.isFinite(opts.floor) ? opts.floor : keloHandoffFloorY()) - keloGroup.position.y);
      }
      if (lie) keloLong.lie = lie;
      // (as high as his knee or more: by its upper half here too, as he takes it off the ground. Bent right down over it his head was in it, the Mushroom Dome)
      const upper = !high && !tall && !lay && !long && !obj.userData.handBars && keloHandoffUpper(u.hoH * obj.scale.y) > 0;
      const deep = Boolean(lie) || lay || !high && !upper && keloHandoffDeep(to.y, u, obj);
      H.down = { obj, t: 0, long: lie, stood, upper, contact: deep ? KELO_HANDOFF.contactDownLow : KELO_HANDOFF.contactDown, to, high, off: obj.position.clone().sub(_hoV), q: obj.quaternion.clone(), qEnd, lay,
        placed: opts.placed || null, real: Boolean(opts.real), parent: opts.parent || null, clip: keloHandoffTripPose() ? null : deep ? 'putLow' : high || tall ? 'putHigh' : 'putDown', started: false, way: opts.way || null };
      u.hoYaw = keloGroup.rotation.y; u.hoStand = { x: keloGroup.position.x, z: keloGroup.position.z };
    }

// Put away without setting it down: it shrinks into his hands
function keloHandoffStow(obj) {
      if (typeof trolleyToteStays === 'function' && trolleyToteStays(obj, true)) return;
      if (!obj.parent) { keloHandoffDispose(obj); return; }
      keloHand.stows.push({ obj, t: 0, s: obj.scale.clone() });
    }

// Into the pack on his back: brought to his shoulder in the hand that has it, over it and down in at the top of the pack, where he lets go of it. What is
// bigger than the pack's mouth is folded and turned to go in, out of sight behind him. (What he bought in LA shrank away in his hands at the shop's door.)
// The way in his own frame, for the hand at his +x: before his shoulder, over it, over the pack, in it
const KELO_PACK = { s: 1.5, back: 0.55, fits: 0.26, way: [[0.42, 2.02, 0.5], [0.44, 2.62, 0.12], [0.2, 2.5, -0.42], [0.06, 1.98, -0.45]], at: [0, 0.34, 0.6, 0.8, 1] };
function keloHandoffPack(obj) {
      if (obj.parent !== keloGroup || keloHandoffTripPose() || (typeof keloLongKind === 'function' && keloLongKind(obj)) || keloHand.pack) return false;
      const size = typeof keloCarrySize === 'function' ? keloCarrySize(obj) : new THREE.Vector3(0.3, 0.3, 0.3), box = _hoBox.setFromObject(obj), mid = box.isEmpty() ? obj.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3());
      keloGroup.updateMatrixWorld(true); keloGroup.worldToLocal(mid);
      const palm = keloPalmLocal(keloRightHand, new THREE.Vector3());
      keloHand.pack = { obj, t: 0, p0: mid, off: obj.position.clone().sub(mid), s0: obj.scale.clone(), fit: Math.min(1, KELO_PACK.fits / Math.max(size.x, size.y, size.z, 0.01)), grip: palm.sub(mid), at: new THREE.Vector3() };
      return true;
    }
// Out of it again the same way back (setCarriedObject opts.fromPack): what he had with him unseen and now takes to its shelf, a find he dug up, the rest of a
// loaf. It was in his hands from one frame to the next. (keloHoldInHands has just put it where it is carried: that is where the way ends)
function keloHandoffOutFrame(O, dt) {
      const H = keloHand, obj = O.obj;
      if (obj.parent !== keloGroup || carriedObject !== obj) { if (O.s0 && obj.parent === keloGroup) obj.scale.copy(O.s0); H.out = null; return; }
      if (!O.s0) {
        const size = typeof keloCarrySize === 'function' ? keloCarrySize(obj) : new THREE.Vector3(0.3, 0.3, 0.3); _hoBox.setFromObject(obj); const mid = _hoBox.isEmpty() ? obj.getWorldPosition(new THREE.Vector3()) : _hoBox.getCenter(new THREE.Vector3());
        keloGroup.updateMatrixWorld(true); keloGroup.worldToLocal(mid);
        O.s0 = obj.scale.clone(); O.off = obj.position.clone().sub(mid); O.fit = Math.min(1, KELO_PACK.fits / Math.max(size.x, size.y, size.z, 0.01)); O.grip = keloPalmLocal(keloRightHand, new THREE.Vector3()).sub(mid); O.p0 = mid; O.at = new THREE.Vector3(); O.hand = new THREE.Vector3();
      }
      O.t += dt; const k = Math.max(0, Math.min(1, (O.t - KELO_PACK.back) / KELO_PACK.s)), e = 1 - k * k * (3 - 2 * k), f = 1 - (1 - O.fit) * smoothstep((e - 0.12) / 0.5), near = Math.min(1, 0.1 / Math.max(0.1, O.grip.length()));
      O.p0.copy(obj.position).sub(O.off); keloHandoffPackAt(O, e, O.at); obj.visible = O.t >= KELO_PACK.back;   // (first his empty hand goes back over his shoulder)
      obj.scale.copy(O.s0).multiplyScalar(f); obj.position.copy(O.off).multiplyScalar(f).add(O.at);
      _hoR.copy(O.grip).multiplyScalar(near + (1 - smoothstep(e / 0.3)) * (1 - near)).add(O.at); keloGroup.localToWorld(O.hand.copy(_hoR));
      _hoReach.l = null; _hoReach.r = O.hand; _hoReach.w = smoothstep(O.t / KELO_PACK.back);
      if (k >= 1) { obj.scale.copy(O.s0); H.out = null; H.after = keloHandoffWide(obj) ? { obj, t: 0 } : null; }
    }
// Where the thing is on that way at k (0 to 1), its middle, in his own frame
function keloHandoffPackAt(P, k, out) {
      const W = KELO_PACK.way, T = KELO_PACK.at; let i = 0; while (i < 3 && k > T[i + 1]) i++;
      const p = n => (n <= 0 ? P.p0 : _hoP[Math.min(n, 4)].set(...W[Math.min(n, 4) - 1])), u = Math.max(0, Math.min(1, (k - T[i]) / (T[i + 1] - T[i]))), a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
      for (const e of ['x', 'y', 'z']) out[e] = 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u);
      return out;
    }
const _hoP = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
function keloHandoffPackFrame(P, dt) {
      const obj = P.obj, H = keloHand; P.t += dt;
      const k = Math.min(1, P.t / KELO_PACK.s), e = k * k * (3 - 2 * k);
      if (!P.gone && (obj.parent !== keloGroup || typeof carriedObject !== 'undefined' && carriedObject)) { keloHandoffDispose(obj); P.gone = true; }   // (something else came into his hands)
      if (!P.gone) {
        keloHandoffPackAt(P, e, P.at); const f = 1 - (1 - P.fit) * smoothstep((e - 0.12) / 0.5);
        obj.scale.copy(P.s0).multiplyScalar(f); obj.position.copy(P.off).multiplyScalar(f).add(P.at);
        // (his palm at the side of it, closer as it is folded)
        _hoR.copy(P.grip).multiplyScalar(Math.min(1, 0.1 / Math.max(0.1, P.grip.length()) + (1 - smoothstep(e / 0.3)) * (1 - 0.1 / Math.max(0.1, P.grip.length())))).add(P.at);
        P.hand = keloGroup.localToWorld((P.hand || new THREE.Vector3()).copy(_hoR));
        if (k >= 1) { keloHandoffDispose(obj); P.gone = true; }
      }
      if (P.gone) { P.out = (P.out || 0) + dt; if (P.out >= KELO_PACK.back) { H.pack = null; return; } }
      if (!P.hand) { H.pack = null; return; }
      _hoReach.l = null; _hoReach.r = P.hand; _hoReach.w = Math.min(1, P.t / 0.2) * (P.gone ? 1 - smoothstep(P.out / KELO_PACK.back) : 1);
    }

function keloHandoffDrop(up) {
      if (up.hide) up.hide.visible = true;
      if (typeof trolleyToteStays === 'function' && trolleyToteStays(up.obj)) return;
      keloHandoffDispose(up.obj);
    }

function keloHandoffDispose(obj) {
      if (!obj) return;
      if (obj.parent) obj.parent.remove(obj);
      obj.traverse(o => { if (o.geometry && !(o.userData && o.userData.sharedGeometry)) o.geometry.dispose(); });
    }

// Halfway between his palms, in keloGroup's space
function keloHandoffHandsLocal(out) {
      keloPalmLocal(keloLeftHand, _hoL);
      keloPalmLocal(keloRightHand, _hoR);
      return out.copy(_hoL).add(_hoR).multiplyScalar(0.5);
    }

function keloHandoffFinishDown(D, early) {
      const H = keloHand, obj = D.obj;
      // left in the world exactly where it was set
      const parent = D.parent || scene;
      if (typeof keloLong !== 'undefined') keloLong.lie = null;
      if (D.long && obj.parent === keloGroup) {   // (cut short: there it lies)
        keloGroup.updateMatrixWorld(true);
        const M = keloGroup.matrixWorld.clone().invert().multiply(D.long.M);
        obj.position.copy(D.long.at).applyMatrix4(M); obj.quaternion.setFromRotationMatrix(M).multiply(D.long.q);
      }
      parent.attach(obj);
      if (early && !D.long) { /* (a new hand-off cut it short: it goes straight to its spot) */
        const u = keloHandoffMeasure(obj);
        const w = new THREE.Vector3(D.to.x, D.to.y - u.hoBottom * obj.scale.y, D.to.z);
        obj.position.copy(parent === scene ? w : parent.worldToLocal(w));
      }
      H.down = null;
      if (!D.real && typeof scatPressGrass === 'function') scatPressGrass(obj);   // (js/scatter.js: no grass stands up through it)
      if (D.real) keloHandoffDispose(obj);
      else if (typeof D.placed === 'function') { try { D.placed(obj); } catch (e) { console.warn('placed', e); } }
      else if (typeof trolleyToteStays === 'function' && trolleyToteStays(obj)) { /* the supply tote: it stands there until he comes for it, js/loadingbays.js */ }
      else if (typeof jobToolSetDown === 'function' && jobToolSetDown(obj)) { /* a job's tool: it lies there until he takes it again */ }
      else {
        H.ghosts.push({ obj, at: Date.now() });
        while (H.ghosts.length > KELO_HANDOFF.ghostMax) keloHandoffDispose(H.ghosts.shift().obj);
      }
    }

// --- Every frame, at the end of finishKeloPose (after keloHoldInHands) -----------------------------------
function keloHandoffFrame(dt) {
      const H = keloHand;
      _hoReach.w = 0;
      if (H.up) { H.after = null; keloHandoffUpFrame(H.up, dt); }
      else if (H.after) {
        const A = H.after;
        A.t += dt;
        if (H.down || H.release || carriedObject !== A.obj || A.obj.parent !== keloGroup || A.t >= 0.6 || !keloHandoffWide(A.obj)) H.after = null;
        else { keloHandoffSides(A.obj, 0.1, 1); _hoReach.w *= 1 - smoothstep(A.t / 0.6); }
      }
      // (sitting down and getting up, the clip takes his hands to his knees and back: his palms stay on what he carries. The casting notice and the
      // tacos hung in the air 25 to 31 cm from them, BUG-331)
      const cur = typeof keloClip !== 'undefined' ? keloClip.cur : null, Y = typeof carriedObject !== 'undefined' ? carriedObject : null;
      const seat = !H.up && !H.down && !H.release && Y && keloGroup && Y.parent === keloGroup && cur && cur.A.grp === 'seat' && cur.phase !== 'loop' && keloHandoffWide(Y);
      H.seatW = Math.max(0, Math.min(1, (H.seatW || 0) + (seat ? dt / 0.12 : -dt / 0.3)));
      if (H.seatW > 0 && !H.up && !H.down && !H.release && Y && Y.parent === keloGroup && keloHandoffWide(Y)) { const w = _hoReach.w; keloHandoffSides(Y, 0.1, 1); _hoReach.w = Math.max(w, smoothstep(H.seatW)); }
      keloHandoffKeep(Y, dt);
      if (H.pack && !H.up && !H.down) keloHandoffPackFrame(H.pack, dt); else if (H.pack) { if (!H.pack.gone) keloHandoffDispose(H.pack.obj); H.pack = null; }
      if (H.out && !H.up && !H.down) keloHandoffOutFrame(H.out, dt); else if (H.out) { if (H.out.s0) H.out.obj.scale.copy(H.out.s0); H.out = null; }
      if (H.down) keloHandoffDownFrame(H.down, dt);
      if (H.release && !H.up && (!H.down || H.down.rest)) {
        // (his hands leave it where it was set)
        const R = H.release;
        R.t += dt;
        _hoReach.l = R.l; _hoReach.r = R.r; _hoReach.w = 1 - smoothstep(R.t / 0.3);
        if (R.t >= 0.3) H.release = null;
      }
      for (let i = H.stows.length - 1; i >= 0; i--) {
        const S = H.stows[i];
        S.t += dt;
        const k = Math.max(0, 1 - S.t / 0.3);
        S.obj.scale.copy(S.s).multiplyScalar(Math.max(0.001, k * k));
        if (k <= 0) { keloHandoffDispose(S.obj); H.stows.splice(i, 1); }
      }
      if (H.placeholder && Date.now() - H.placeholderAt > 20000) { keloHandoffDispose(H.placeholder); H.placeholder = null; }
      if (H.ghosts.length && keloGroup) {
        const now = Date.now(), P = keloGroup.position;
        H.ghosts = H.ghosts.filter(g => {
          if (!g.obj.parent) return false;
          g.obj.getWorldPosition(_hoW);
          // (never beside him: the board on his bench was gone after three minutes of planing it, his hands after nothing)
          const far = Math.hypot(_hoW.x - P.x, _hoW.z - P.z);
          if (now - g.at > KELO_HANDOFF.ghostMs && far > KELO_HANDOFF.ghostNear || far > KELO_HANDOFF.ghostFar) { keloHandoffDispose(g.obj); return false; }
          return true;
        });
      }
      // (sitting down or getting up with a thing between his palms: they stay on it, his arms went out 27 cm wide of a plate of tacos)
      { const c = typeof keloClip !== 'undefined' && keloClip.cur, o = typeof carriedObject !== 'undefined' ? carriedObject : null, free = !H.up && !H.after && !H.down && !H.release;
        const on = Boolean(free && c && c.A.grp === 'seat' && c.phase !== 'loop' && !keloClip.riding && o && o.parent === keloGroup && keloHandoffWide(o));
        H.seat = free && o && o.parent === keloGroup ? Math.max(0, Math.min(1, (H.seat || 0) + (on ? dt / 0.15 : -dt / 0.35))) : 0;
        if (H.seat > 0) { keloHandoffSides(o, 0.1, 1); _hoReach.w = smoothstep(H.seat); } }
      if (!H.up && !H.down && !H.pack && !H.out && H.waiters.length) { const w = H.waiters; H.waiters = []; w.forEach(f => f()); }
    }

// How far his fists are shut round a long thing's handle as he takes it: they shut as they come to it, and it is lifted in them (a shovel rose in half open hands)
// ...and on what he carries between his palms: pinched by its edges when it is thin (his notice, a sheet of paper, a watch by its strap), his fingers round it when it is
// slim (a mug, a jar). His hands were as good as open on both
const KELO_PINCH = { thin: 0.09, slim: 0.34, on: 0.72, round: 0.5 };
function keloHandoffPinch() {
      const K = keloHand.keep, o = K && K.on && K.obj; if (!o || o.userData.handBars || keloHand.up || keloHand.down) return null;
      const s = keloCarrySize(o); return Math.min(s.x, s.y, s.z) < KELO_PINCH.thin ? KELO_PINCH.on : s.x < KELO_PINCH.slim ? KELO_PINCH.round : null;
    }
function keloHandoffFist() { const U = keloHand.up; if (!U) return keloHandoffPinch(); return U.long && U.t > U.contact - 0.25 ? 0.3 + 0.55 * smoothstep(Math.min(1, (U.t - U.contact + 0.25) / 0.25)) : null; }
// His hands not on it yet at the moment he would have it, and still on their way: it waits for them, 0.4 s at most (a shovel, a wheel came the last 7 to 13 cm to him)
function keloHandoffComing(U) {
      if (_hoReach.w < 0.5 || typeof keloPalmOff !== 'function') return false;
      const far = Math.max(keloPalmOff(keloLeftHand, _hoReach.l), keloPalmOff(keloRightHand, _hoReach.r)), was = U.far === undefined ? Infinity : U.far; U.far = far;
      return far > 0.06 && far < was - 0.002;
    }
function keloHandoffUpFrame(U, dt) {
      const H = keloHand, obj = U.obj;
      if (!obj || (!U.attached && obj.parent !== scene) || carriedObject !== obj) { if (!U.attached) keloHandoffDrop(U); H.up = null; return; }
      U.t += dt;
      if (U.t < 0) return;
      if (!U.started) { U.started = true; if (U.clip && typeof keloClipShot === 'function') keloClipShot(U.clip); }
      if (!U.attached) {
        // hands to its sides (the side facing him across), or to a long tool's handle
        if (U.long) {
          U.long = (U.lies ? keloLongLies(obj) : keloLongStands(obj)) || U.long;   // (in his frame as he goes down)
          _hoL.copy(U.long.R).addScaledVector(U.long.A, U.long.sep); _hoR.copy(U.long.R);
          _hoReach.l = keloGroup.localToWorld(_hoL); _hoReach.r = keloGroup.localToWorld(_hoR);
          _hoReach.w = smoothstep((U.t - 0.1) / (U.contact - 0.25));
        } else if (U.flat) keloHandoffAlong(_hoBox.setFromObject(obj).getCenter(_hoW), U.flat, U.contact, U.t);
        else keloHandoffSides(obj, U.contact, U.t);
        if (U.t >= U.contact && (U.t >= U.contact + 0.4 || U.long && U.lies || !keloHandoffComing(U))) {
          if (U.hide && U.hide.parent) U.hide.visible = false;
          keloGroup.attach(obj);
          U.attached = true;
          H.release = null;   // (his hands are done with what he set down before it: a long tool's own grips wait for that)
          if (U.long) keloLongTaken(obj, U.long);
          U.p0 = obj.position.clone(); U.q0 = obj.quaternion.clone();
          if (U.flat) U.grips = [_hoL, _hoR].map(p => obj.worldToLocal(p.clone()));   // (where he has hold of it as it lies)
        }
        return;
      }
      // in his hands: from where it lay into the carrying grip as he straightens up (keloHoldInHands has
      // just put it where it is carried)
      U.k = Math.min(1, U.k + dt / (U.long || U.way ? 0.8 : 0.4));
      if (U.long) { if (U.k >= 1) H.up = null; return; }   // (in his fists all the way up, js/longtools.js)
      const k = U.way ? smoothstep(Math.max(0, (U.k - 0.4) / 0.6)) : smoothstep(U.k);
      if (U.way) obj.position.lerpVectors(_hoV.copy(U.p0).addScaledVector(keloHandoffWay(U.way), smoothstep(Math.min(1, U.k / 0.5))), obj.position, k);
      else obj.position.lerpVectors(U.p0, obj.position, k);
      _hoQ.copy(U.q0).slerp(obj.quaternion, k);
      obj.quaternion.copy(_hoQ);
      // (his hands let the reach go as the carrying grip takes over)
      keloHandoffSides(obj, 0.1, 1, null, null, U.k);
      if (U.grips) {   // (it comes upright in his hands: from where he took hold of it to its sides, not at once: 27 cm off a guitar, BUG-173)
        _hoL.lerpVectors(obj.localToWorld(_hoBox.min.copy(U.grips[0])), _hoBox.max.copy(_hoL), k);
        _hoR.lerpVectors(obj.localToWorld(_hoBox.min.copy(U.grips[1])), _hoBox.max.copy(_hoR), k);
      }
      // (his hands stay on its sides until it has nearly reached the grip, so it never drifts on its own)
      // (a box between his palms: still there while the last of the clip leaves his arms, else they stood 21 cm wide of it as he set off)
      const wide = keloHandoffWide(obj);
      if (!wide) _hoReach.w *= 1 - smoothstep(Math.max(0, (U.k - 0.75) / 0.25));
      if (U.k >= 1) { H.up = null; H.after = wide ? { obj, t: 0 } : null; }
    }

// Carried between both palms and narrower than his hands hang apart (a sheet of paper, a box of cake): they stay on its sides as long as he stands or walks with
// it. They let go of it 0.6 s after he had it, and it hung in the air 5 to 7 cm from either. Where they are is kept in his own frame from the moment he
// has it, not read off the thing (it hangs between his palms: the two would drift off together). Whatever else asks for a hand goes first
const KELO_KEEP = { wide: 0.62, on: 0.25, off: 0.3, slack: 0.12 };
// Taken from high up or low down, it comes to where he carries things, his forearms out level before him: his palms stayed where
// they had taken it, and he walked about with the casting notice held up over his eyes (BUG-740)
function keloKeepSettle(K, obj, dt) {
      // (a crate by its hand holes: against his belly, his elbows bent, its foot about as high as his knee comes up. Lower down it was 5 cm in his thigh, and held off that his
      // arms were too short: his hands lay 9 cm behind the holes)
      const G = keloGrips(obj), bars = Boolean(obj.userData.handBars && G), up = 0.38, out = up + 1.05, L = KELO_FOREARM + KELO_PALM * 0.5, y = bars ? KELO_STRIDE_Y - 0.19 + G.hold.y : KELO_SHOULDER.y - KELO_UPPER_ARM * Math.cos(up) - L * Math.cos(out), z = KELO_UPPER_ARM * Math.sin(up) + L * Math.sin(out);
      if (K.to !== obj) { K.to = obj; K.off = bars || Math.abs((K.l.y + K.r.y) / 2 - y) > KELO_KEEP.slack; }
      if (!K.off) return;
      const goal = Math.max(z, KELO_CHEST + keloCarrySize(obj).z / 2);   // (by the faces he found, keloGrips: they are where they are, only its height comes)
      for (const p of [K.l, K.r]) { p.y = dampTo(p.y, y, 4, dt); if (!G) p.z = dampTo(p.z, goal, 4, dt); }
    }
const keloKeepPoint = (K, p, out) => { out.copy(p); out.z += K.shift || 0; return keloGroup.localToWorld(out); };
function keloHandoffKeep(obj, dt) {
      const H = keloHand, K = H.keep || (H.keep = { obj: null, w: 0, l: new THREE.Vector3(), r: new THREE.Vector3() });
      K.on = false; const has = obj && keloGroup && obj.parent === keloGroup && !H.up && !H.down && !H.release && !H.pack && !H.out && keloHandoffWide(obj);
      if (!has) { K.obj = null; K.w = 0; return; }
      if (K.obj !== obj) {
        const u = keloHandoffMeasure(obj); K.obj = obj; K.to = null; K.w = 0; K.s0 = obj.userData.stride || 0; K.shift = 0; K.fits = u.hoW < KELO_KEEP.wide && !(obj.userData.fist || obj.userData.pushTool);
        if (K.fits) { const w = _hoReach.w; keloHandoffSides(obj, 0.1, 1); _hoReach.w = w; keloGroup.updateMatrixWorld(true); keloGroup.worldToLocal(K.l.copy(_hoL)); keloGroup.worldToLocal(K.r.copy(_hoR)); }
        // (where its own faces are at the height it is held: an easel, a bench, a guitar stood 9 to 28 cm from either palm)
        if (!(obj.userData.fist || obj.userData.pushTool)) { const G = keloGrips(obj); if (G) { obj.updateMatrix(); K.l.copy(G.hold.l).applyMatrix4(obj.matrix); K.r.copy(G.hold.r).applyMatrix4(obj.matrix); K.fits = true; } }
      }
      // (on a chair too: his hands lay on his knees, and the notice hung in the air between them, BUG-754)
      const on = K.fits && typeof keloAnim !== 'undefined' && !state.riding && keloAnim.mode !== 'dig' && keloAnim.mode !== 'weld' && !(typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.A !== KELO_ACTS.sit) && !(typeof keloReach !== 'undefined' && keloReach.fn && keloReach.asks !== false);   // (a step whose hands have nothing to do just now asks for nothing)
      K.w = Math.max(0, Math.min(1, K.w + (on ? dt / KELO_KEEP.on : -dt / KELO_KEEP.off)));
      const w = smoothstep(K.w); if (w <= 0.001 || w <= _hoReach.w) return;
      if (on) keloKeepSettle(K, obj, dt);
      K.shift = 0.1 * ((obj.userData.stride || 0) - K.s0) * w;   // (held further off his knees as he walks, js/animations.js keloHoldInHands: his palms with it, they were left 6 cm behind)
      keloKeepPoint(K, K.l, _hoL); keloKeepPoint(K, K.r, _hoR); _hoReach.l = _hoL; _hoReach.r = _hoR; _hoReach.w = w; K.on = true;
    }
// Where his palms find something to hold on its two sides. By the height it is carried by; with no face there for both (an easel's thin legs, the open side of a
// bench, a printer's frame: 9 to 28 cm from either palm), by the height nearest to it that has them. Looked for once, on its own upright: { y: that height over its
// foot, l, r: the points in its own frame (his -x side, his +x side) }, or null: held as its size says. heights: over its foot, the first is the one he would like
const KELO_GRIPS = { far: 0.5, step: 0.09, most: 1.15, arm: 0.76, tris: 10000 };   // (arm: from his shoulder to his palm; most: the highest over its foot)
function keloGripSearch(obj, heights) {
      const size = keloCarrySize(obj), c = keloCarryCentre(obj), turn = obj.userData.carryTurn || 0, parent = obj.parent, p0 = obj.position.clone(), q0 = obj.quaternion.clone();
      if (parent) parent.remove(obj); obj.position.set(0, 0, 0); obj.rotation.set(0, turn, 0); obj.updateMatrixWorld(true);
      const cx = c.x * Math.cos(turn) + c.z * Math.sin(turn), cz = c.z * Math.cos(turn) - c.x * Math.sin(turn), foot = c.y - size.y / 2, half = Math.max(0.12, Math.min(0.5, size.x / 2)), held = Math.max(0.6, KELO_CHEST + size.z / 2), z = Math.min(held, 0.72) - held + cz, H = heights.map(h => foot + h);
      const far = H.map(() => [KELO_GRIPS.far, KELO_GRIPS.far]), at = H.map(() => [null, null]), lo = Math.min(...H), hi = Math.max(...H), A = [_hoTri.a, _hoTri.b, _hoTri.c]; let n = 0;
      obj.traverse(o => { if (o.isMesh && o.geometry.attributes.position) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      const step = Math.max(1, Math.ceil(n / KELO_GRIPS.tris));
      obj.traverseVisible(o => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || o.userData.isLabel) return;
        const P = o.geometry.attributes.position, I = o.geometry.index, N = (I ? I.count : P.count) / 3, e = o.matrixWorld.elements;
        for (let i = 0; i < N; i += step) {
          // (its height alone tells for most of them: worked out first)
          for (let k = 0; k < 3; k++) { const n = I ? I.getX(i * 3 + k) : i * 3 + k; A[k].set(P.getX(n), P.getY(n), P.getZ(n)); _hoY[k] = e[1] * A[k].x + e[5] * A[k].y + e[9] * A[k].z + e[13]; }
          const y0 = Math.min(_hoY[0], _hoY[1], _hoY[2]), y1 = Math.max(_hoY[0], _hoY[1], _hoY[2]); if (y0 > hi || y1 < lo) continue;
          let cut = false; for (let j = 0; j < H.length && !cut; j++) cut = y0 <= H[j] && y1 >= H[j]; if (!cut) continue;
          for (let k = 0; k < 3; k++) A[k].applyMatrix4(o.matrixWorld);
          for (let j = 0; j < H.length; j++) {
            const y = H[j]; if (y0 > y || y1 < y || y1 - y0 < 1e-6) continue;
            // (the cut through the triangle at that height, and its nearest point to where that palm would like to be)
            let u = 0; for (let k = 0; k < 3 && u < 2; k++) { const a = A[k], b = A[(k + 1) % 3]; if ((a.y - y) * (b.y - y) > 0 || a.y === b.y) continue; (u++ ? _hoTo2 : _hoTo1).copy(a).lerp(b, (y - a.y) / (b.y - a.y)); } if (u < 2) continue;
            for (const k of [0, 1]) {
              const s = k ? 1 : -1, dx = _hoTo2.x - _hoTo1.x, dz = _hoTo2.z - _hoTo1.z, l2 = dx * dx + dz * dz, t = l2 > 1e-12 ? Math.max(0, Math.min(1, ((cx + s * half - _hoTo1.x) * dx + (z - _hoTo1.z) * dz) / l2)) : 0, x = _hoTo1.x + dx * t, w = _hoTo1.z + dz * t, d = Math.hypot(x - cx - s * half, w - z);
              if (d >= far[j][k] || (x - cx) * s < 0.04 || Math.hypot(x - cx - s * KELO_SHOULDER.x, w - cz + held, 0.35) > KELO_GRIPS.arm) continue;
              far[j][k] = d; at[j][k] = (at[j][k] || new THREE.Vector3()).set(x + s * 0.02, y, w);
            }
          }
        }
      });
      let best = -1, least = 1e9; for (let j = 0; j < H.length; j++) { const d = far[j][0] + far[j][1] + 0.3 * Math.abs(heights[j] - heights[0]); if (at[j][0] && at[j][1] && d < least - 1e-6) { least = d; best = j; } if (!j && best === 0 && Math.max(...far[0]) < 0.16) break; }
      const own = best < 0 ? null : { y: heights[best], l: obj.worldToLocal(at[best][0]), r: obj.worldToLocal(at[best][1]) };
      obj.position.copy(p0); obj.quaternion.copy(q0); if (parent) parent.add(obj); obj.updateMatrixWorld(true);
      return own;
    }
const _hoY = [0, 0, 0], _hoTo1 = new THREE.Vector3(), _hoTo2 = new THREE.Vector3();
// { hold: as he carries it, take: as something tall stands before him (KELO_HANDOFF.tall): there he takes it higher up }, or null
function keloGrips(obj) {
      const u = obj.userData; if (u.handGrips !== undefined) return u.handGrips;
      // (sideGrip { x, y }: where its sides are in its own frame, told by who made it: a bowl with leaves and a fork standing out of it was held over its rim)
      if (u.sideGrip) { const b = u.sideGrip, c = keloCarryCentre(obj); return (u.handGrips = { hold: { y: b.y * obj.scale.y - (c.y - keloCarrySize(obj).y / 2), l: new THREE.Vector3(-b.x, b.y, 0), r: new THREE.Vector3(b.x, b.y, 0) }, take: null }); }
      if (u.handBars) { const b = u.handBars, y = keloCarryCentre(obj), k = obj.scale.y; return (u.handGrips = { hold: { y: b.y * k - (y.y - keloCarrySize(obj).y / 2), l: new THREE.Vector3(-b.x, b.y, 0), r: new THREE.Vector3(b.x, b.y, 0) }, take: null }); }
      if (u.realModelPending) { u.gripLate = true; return null; }
      if (typeof KELO_SHOULDER === 'undefined' || typeof keloCarrySize !== 'function') return null;
      u.handGrips = null; if (keloCarrySoft(obj) || u.fist || u.pushTool || u.hangAt || u.armHold || (typeof keloLongKind === 'function' && keloLongKind(obj)) || keloHandlesOf(obj)) return null;
      const h = keloCarrySize(obj).y, w = Math.max(keloCarrySize(obj).x, keloCarrySize(obj).z); if (w < 0.3) return null;   // (small: in one fist)
      const want = keloCarryGripLow(h), row = (y, lo, hi) => { const L = [y]; for (let k = 1; k < 8; k++) for (const s of [-1, 1]) { const q = y + s * k * KELO_GRIPS.step; if (q > lo && q < hi) L.push(q); } return L; };
      const rows = row(want, 0.02, Math.min(h - 0.02, KELO_GRIPS.most)); let hold = keloGripSearch(obj, rows);
      // (nothing for both hands on this side of it: its other side before him, unless he has been seen with it in his hands. An easel's one back leg was towards him)
      if (!hold && (obj.parent !== keloGroup || !u.gripLate)) { const t = u.carryTurn || 0; u.carryTurn = t + Math.PI; hold = keloGripSearch(obj, rows); if (!hold) u.carryTurn = t; else delete u.carryBand; }
      if (!hold) return null;
      // (knee-high: only off the ground, where its lower third is beyond his arms, keloHandoffGrips)
      const mid = keloHandoffUpper(h) > 0, y = h * (mid ? keloHandoffUpper(h) : keloHandoffUpAt(h)), take = mid || h > KELO_HANDOFF.tall ? keloGripSearch(obj, row(y, y - 0.3, Math.min(h - 0.02, y + 0.3))) : null;
      return (u.handGrips = { hold, take, mid });
    }
const keloHandoffUpAt = h => (h > KELO_HANDOFF.tall ? Math.min(0.8, Math.max(0.45, 1.4 / h)) : 0.45);
// A crate with a hand hole in either end (userData.handBars { x, y }: the bar over the hole, in the thing's own frame, along its z): his fingers go through and
// shut under the bar, his thumb over the rim. The way the bar runs, in the world, while he has it or takes it; null: anything else
const _hoBar = new THREE.Vector3();
function keloHandoffBar() {
      const H = keloHand, o = H.up && H.up.obj || H.down && H.down.obj || (H.keep && H.keep.on ? H.keep.obj : null); if (!o || !o.userData.handBars || o.userData.handBars.off) return null;
      _hoBar.hook = 0.8;   // (js/kelo-ik.js keloHookHand: his hand down the outside, his fingers in through the hole. He took it from above, his fingers over the rim)
      return _hoBar.set(0, 0, 1).transformDirection(o.matrixWorld);
    }
// Something held between both palms (not in one fist, by a loop or by handles of its own)
function keloHandoffWide(obj) {
      const u = obj.userData;
      return !(u.inFist || u.hangAt || u.armHold || (typeof keloLongKind === 'function' && keloLongKind(obj)) || (typeof keloHandlesOf === 'function' && keloHandlesOf(obj)) || (typeof softInOneHand === 'function' && softInOneHand(obj)));
    }
function keloHandoffLetGoLong(D) {
      _hoL.copy(D.long.R).addScaledVector(D.long.A, D.long.sep).applyMatrix4(D.long.M); _hoR.copy(D.long.R).applyMatrix4(D.long.M);
      keloHand.release = { l: _hoL.clone(), r: _hoR.clone(), t: 0 };
    }
function keloHandoffDownFrame(D, dt) {
      const obj = D.obj;
      if (!obj || (obj.parent !== keloGroup && !D.rest)) { keloHand.down = null; if (typeof keloLong !== 'undefined') keloLong.lie = null; return; }
      D.t += dt;
      if (!D.started) { D.started = true; if (D.clip && typeof keloClipShot === 'function') keloClipShot(D.clip); }
      const u = keloHandoffMeasure(obj);
      keloGroup.updateMatrixWorld(true);
      if (D.long) {
        if (D.t < D.contact) { if (typeof carriedObject === 'undefined' || !carriedObject) keloLongHold(false); return; }
        // his fists open, and it sinks the last bit onto the ground (more of it when they could not get right down)
        if (!D.rest) {
          keloHandoffLetGoLong(D);
          scene.attach(obj);
          const at = D.long.at.clone().applyMatrix4(D.long.M), q = new THREE.Quaternion().setFromRotationMatrix(D.long.M).multiply(D.long.q);
          D.rest = { p0: obj.position.clone(), q0: obj.quaternion.clone(), at, q, t0: D.t, s: Math.max(0.12, Math.min(0.4, obj.position.distanceTo(at) / 1.6)) };
          return;
        }
        const E = D.rest, k = Math.min(1, (D.t - E.t0) / E.s);
        obj.position.lerpVectors(E.p0, E.at, k * k); obj.quaternion.copy(E.q0).slerp(E.q, k);
        if (k >= 1) keloHandoffFinishDown(D, false);
        return;
      }
      // follows his hands down...
      keloHandoffHandsLocal(_hoV).add(D.off);
      // ...and arrives exactly on its spot at the contact frame
      const ease = D.stood ? D.contact : D.way ? Math.min(0.7, D.contact) : 0.32, on = (D.t - (D.contact - ease)) / ease, a = smoothstep(D.way ? on / 0.6 : on);   // (a long tool stood on a belt: all the way there, it has further to go)
      // (laid flat: it rests on its thin side, its middle over the spot, turned with him: D.qEnd is in his frame)
      if (D.lay) {
        _hoW.set(D.to.x, D.to.y + u.hoBackZ, D.to.z).sub(_hoBox.min.set(0, (u.hoBottom + u.hoH / 2) * obj.scale.y, 0).applyQuaternion(_hoQ.copy(D.qEnd).premultiply(keloGroup.quaternion)));
      }
      else _hoW.set(D.to.x, D.to.y - (D.stood ? D.stood.bottom : u.hoBottom * obj.scale.y), D.to.z);
      keloGroup.worldToLocal(_hoW); if (D.way) _hoW.addScaledVector(keloHandoffWay(D.way), 1 - smoothstep(Math.max(0, (on - 0.5) / 0.5)));
      if (D.stood) { _hoW.x -= D.stood.x; _hoW.z -= D.stood.z; }
      obj.position.lerpVectors(_hoV, _hoW, a);
      obj.quaternion.copy(D.q).slerp(D.qEnd, a);
      // hands to its sides at the spot (one laid on its side: along it, either side of its middle)
      if (D.lay) keloHandoffAlong(_hoW.set(D.to.x, D.to.y + Math.max(0.03, u.hoBackZ), D.to.z), u.hoH * obj.scale.y, D.contact, D.t);
      else {
        const on = D.stood ? keloLongStands(obj) : null;
        if (on) {   // (his fists stay on its handle until it stands there)
          _hoReach.l = keloGroup.localToWorld(_hoL.copy(on.R).addScaledVector(on.A, on.sep)); _hoReach.r = keloGroup.localToWorld(_hoR.copy(on.R)); _hoReach.w = 1;
        } else keloHandoffSides(obj, D.contact, D.t, D.to, u);
      }
      if (D.t >= D.contact) {
        keloHand.release = { l: _hoL.clone(), r: _hoR.clone(), t: 0 };
        keloHandoffFinishDown(D, false);
      }
    }

// It lies, hangs or stands there turned some way of its own (a tee edge on along a rail, a skateboard on its end: js/lahollywood.js laStockTake sets it so
// after it was asked for): his palms go to how wide it is across him as it is now and follow it as it turns in his hands. They went to its longest side,
// 10 to 19 cm wide of it, and it jumped the rest
function keloHandoffAskew(obj) {
      const U = keloHand.up; if (!U || U.obj !== obj || U.long || U.flat || U.attached) return;
      const p = obj.position.clone(), q = obj.quaternion.clone(); obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true);
      _hoBox.setFromObject(obj); U.askew = _hoBox.isEmpty() ? null : _hoBox.getSize(new THREE.Vector3()).multiplyScalar(0.5); obj.position.copy(p); obj.quaternion.copy(q); obj.updateMatrixWorld(true);
    }
// From its middle out to its side along his own left and right
const _hoAcross = new THREE.Vector3(), keloHandoffHalf = (now, full, k) => now + (full - now) * smoothstep(Math.max(0, Math.min(1, k)));
function keloHandoffAcross(obj, h, rx, rz) {
      const d = _hoAcross.set(rx, 0, rz).applyQuaternion(obj.getWorldQuaternion(_hoQ).invert()); let r = 0.32;
      for (const a of ['x', 'y', 'z']) if (Math.abs(d[a]) > 1e-4) r = Math.min(r, h[a] / Math.abs(d[a]));
      return Math.max(0.02, r);
    }

// ...and to the thing itself there: its outermost place on his left and right at that height, however deep that lies (a skateboard stands with its wheels to
// him: his palms went as deep as the wheels, 9 cm before the board). Looked for once; from when he has it they go over to where he carries it by
const _hoRay = new THREE.Raycaster(), _hoEdge = new THREE.Vector3(), _hoDir = new THREE.Vector3();
function keloHandoffEdges(obj, U, rx, rz) {
      if (U.edges === undefined) {
        obj.updateMatrixWorld(true); const b = _hoBox.setFromObject(obj), R = b.getSize(new THREE.Vector3()).length() / 2 + 0.05, m = _hoW.clone(), find = s => {
          let best = null, far = 0;
          for (let k = -22; k <= 22; k++) {   // (1 cm apart: a skateboard is thicker than that, 2.5 cm apart they went past a thin one)
            _hoDir.set(-rx * s, 0, -rz * s); _hoRay.set(_hoEdge.set(m.x + rx * s * R - rz * k * 0.016, m.y, m.z + rz * s * R + rx * k * 0.016), _hoDir); _hoRay.near = 0; _hoRay.far = R; _hoRay.layers.mask = -1;
            const h = _hoRay.intersectObject(obj, true).find(q => q.object.visible); if (!h) continue; const out = R - h.distance; if (out > far + 0.004) { far = out; best = h.point.clone(); }
          }
          return best; };
        const l = find(-1), r = find(1); U.edges = l && r ? { l: obj.worldToLocal(l), r: obj.worldToLocal(r) } : null;
      }
      const w = U.edges ? 1 - smoothstep(Math.min(1, (U.k || 0) / 0.5)) : 0; if (w <= 0) return;
      _hoL.lerp(obj.localToWorld(_hoEdge.copy(U.edges.l)), w); _hoR.lerp(obj.localToWorld(_hoEdge.copy(U.edges.r)), w);
    }

// Reach targets for both hands at the thing's sides, weighted up to the contact frame
function keloHandoffSides(obj, contact, t, to, u, lift = null) {
      u = u || keloHandoffMeasure(obj);
      const U = keloHand.up, yaw = keloGroup.rotation.y, rx = Math.cos(yaw), rz = -Math.sin(yaw), full = Math.min(0.32, Math.max(0.06, u.hoW / 2)), half = U && U.obj === obj && U.askew ? keloHandoffHalf(keloHandoffAcross(obj, U.askew, rx, rz), full, (U.k - 0.6) / 0.4) : U && U.obj === obj && U.half ? keloHandoffHalf(U.half, full, U.k) : full;
      const tallH = u.hoH * obj.scale.y, up0 = keloHandoffUpAt(tallH), D = keloHand.down, down = D && D.obj === obj && D.upper, hi = down || U && U.obj === obj && U.upper ? keloHandoffUpper(tallH) : 0, up = hi ? hi + (up0 - hi) * (down ? 1 - smoothstep(D.t / D.contact) : smoothstep(U.k || 0)) : up0, G = keloGrips(obj);
      if (to) _hoW.set(to.x, to.y + tallH * up, to.z);
      else {
        obj.updateMatrixWorld(true);
        obj.getWorldPosition(_hoW);
        _hoW.y += (u.hoBottom + u.hoH * up) * obj.scale.y;
      }
      if (u.hoMid) _hoW.add(_hoMid.set(u.hoMid[0] * obj.scale.x, 0, u.hoMid[1] * obj.scale.z).applyQuaternion(obj.getWorldQuaternion(_hoQ)));
      // (a sheet longer than his arms: not at its middle but as far in from its near edge as he can reach)
      const kx = keloGroup.position.x - _hoW.x, kz = keloGroup.position.z - _hoW.z, away = Math.hypot(kx, kz);
      if (away > KELO_HANDOFF.reach) {
        _hoBox.setFromObject(obj);
        const ux = kx / away, uz = kz / away, ex = (_hoBox.max.x - _hoBox.min.x) / 2, ez = (_hoBox.max.z - _hoBox.min.z) / 2;
        const edge = Math.min(Math.abs(ux) > 1e-6 ? ex / Math.abs(ux) : Infinity, Math.abs(uz) > 1e-6 ? ez / Math.abs(uz) : Infinity);
        const go = Math.max(0, Math.min(away - KELO_HANDOFF.reach, edge - 0.05));
        _hoW.x += ux * go; _hoW.z += uz * go;
      }
      _hoL.set(_hoW.x - rx * half, _hoW.y, _hoW.z - rz * half);
      _hoR.set(_hoW.x + rx * half, _hoW.y, _hoW.z + rz * half);
      if (G) keloHandoffGrips(obj, G, to, u, lift);
      if (U && U.obj === obj && U.askew && !to) keloHandoffEdges(obj, U, rx, rz);
      // (what he holds in one fist by a point of its own: his fist to that point, not to its side. The watering can came 13 cm to his hand)
      const F = obj.userData.fist; if (F && F.at) { _hoGR.fromArray(F.at); if (to) { _hoGR.multiply(obj.scale).applyQuaternion(obj.getWorldQuaternion(_hoQ)); _hoR.set(to.x + _hoGR.x, to.y - u.hoBottom * obj.scale.y + _hoGR.y, to.z + _hoGR.z); } else obj.localToWorld(_hoR.copy(_hoGR)); }
      _hoReach.l = _hoL; _hoReach.r = _hoR;
      _hoReach.w = smoothstep((t - 0.08) / Math.max(0.1, contact - 0.12));
    }

// ...and at the points of it his palms hold it by (keloGrips): as it stands there (to: as it will stand there), or going over from where he took it to where he
// carries it (lift: how far he has it up, 0 to 1)
function keloHandoffGrips(obj, G, to, u, lift) {
      obj.updateWorldMatrix(true, false); const U = keloHand.up, D = keloHand.down, down = to && D && D.obj === obj && D.upper, A = G.take && !(G.mid && !down && !(U && U.obj === obj && U.upper && !to)) && (lift === null ? to || obj.parent !== keloGroup : true) ? G.take : G.hold, turn = obj.userData.carryTurn || 0, yaw = keloGroup.rotation.y;
      // (as far as it is turned to him as he carries it: what lies askew is taken by its sides)
      _hoGL.set(-Math.sin(turn), 0, Math.cos(turn)).applyQuaternion(obj.getWorldQuaternion(_hoQ)); const on = smoothstep((_hoGL.x * Math.sin(yaw) + _hoGL.z * Math.cos(yaw) - 0.75) / 0.2); if (on <= 0) return;
      _hoGL.copy(A.l); _hoGR.copy(A.r); if (A === G.take && lift !== null) { _hoGL.lerp(G.hold.l, smoothstep(lift)); _hoGR.lerp(G.hold.r, smoothstep(lift)); }
      if (down && A === G.take) { const k = 1 - smoothstep(D.t / D.contact); _hoGL.lerp(G.hold.l, k); _hoGR.lerp(G.hold.r, k); }   // (up its sides from where he carries it by)
      if (to) for (const v of [_hoGL, _hoGR]) { v.multiply(obj.scale).applyQuaternion(_hoQ); v.x += to.x; v.y += to.y - u.hoBottom * obj.scale.y; v.z += to.z; } else { obj.localToWorld(_hoGL); obj.localToWorld(_hoGR); }
      _hoL.lerp(_hoGL, on); _hoR.lerp(_hoGR, on);
    }
const _hoGL = new THREE.Vector3(), _hoGR = new THREE.Vector3();

// The same for a thing `len` long lying across in front of him, its middle at `mid`: a hand to each side of the middle
function keloHandoffAlong(mid, len, contact, t) {
      const half = Math.min(0.3, len * 0.3), yaw = keloGroup.rotation.y, rx = Math.cos(yaw), rz = -Math.sin(yaw);
      _hoL.set(mid.x - rx * half, mid.y, mid.z - rz * half);
      _hoR.set(mid.x + rx * half, mid.y, mid.z + rz * half);
      _hoReach.l = _hoL; _hoReach.r = _hoR;
      _hoReach.w = smoothstep((t - 0.08) / Math.max(0.1, contact - 0.2));
    }

// For js/kelo-ik.js: { l, r, w } while his hands go to a thing, or null
function keloHandoffReach() {
      // (a long tool in his hands: his grips on its handle, once it is his and until he sets it down, js/longtools.js)
      if ((!keloHand.down || keloHand.down.long && !keloHand.down.rest) && !keloHand.release && !keloHand.pack && (!keloHand.up || keloHand.up.attached) && typeof keloLongReach === 'function') {
        const long = keloLongReach();
        if (long) return long;
      }
      // (what he carries between his palms: where he is in this frame, not in the one before. A step at a quick walk is 10 cm)
      const K = keloHand.keep; if (K && K.on && _hoReach.w > 0.001) { keloGroup.updateWorldMatrix(true, false); keloKeepPoint(K, K.l, _hoL); keloKeepPoint(K, K.r, _hoR); }
      return _hoReach.w > 0.001 ? _hoReach : !keloHand.up && !keloHand.down && !keloHand.release ? keloHandlesReach() : null;
    }
// A thing with two handles of its own (the post driver, js/animations.js KELO_HANDLES): while he walks both hands stay on them.
// Setting off or turning his arms swing a little, and one of them came off its handle (BUG-173). At work his clip moves it.
const keloHandlesHeld = { l: new THREE.Vector3(), r: new THREE.Vector3(), w: 1, gm: new THREE.Matrix4(), had: false };
function keloHandlesReach() {
      const G = keloHandlesHeld, obj = typeof carriedObject !== 'undefined' ? carriedObject : null;
      const own = obj && obj.parent === keloGroup && !obj.userData.armHold && !state.riding && keloAnim.mode === 'walk' && typeof keloHandlesOf === 'function' ? keloHandlesOf(obj) : null;
      if (!own) { G.had = false; return null; }
      obj.updateMatrix(); keloGroup.updateMatrixWorld(true);
      // (what is left of the way to them is eased in his own frame, not in the world behind him, as in keloLongReach)
      if (G.had) { G.gm.invert().premultiply(keloGroup.matrixWorld); if (keloIK.hasReachL) keloIK.reachPosL.applyMatrix4(G.gm); if (keloIK.hasReachR) keloIK.reachPosR.applyMatrix4(G.gm); }
      G.gm.copy(keloGroup.matrixWorld); G.had = true;
      keloGroup.localToWorld(G.l.set(-own.w / 2, own.y, 0).applyMatrix4(obj.matrix));
      keloGroup.localToWorld(G.r.set(own.w / 2, own.y, 0).applyMatrix4(obj.matrix));
      return G;
    }

// His mailbox parcel (or anything already in his hand) stays there until it becomes the carried thing
function keloHandoffHoldInHand(obj, hand) {
      if (keloHand.placeholder) keloHandoffDispose(keloHand.placeholder);
      (hand || keloLeftHand).attach(obj);
      keloHand.placeholder = obj;
      keloHand.placeholderAt = Date.now();
    }
