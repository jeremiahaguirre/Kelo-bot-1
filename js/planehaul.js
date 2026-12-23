// Kelo-bot-1 — js/planehaul.js
// Loaded after scriptmoves.js. His airplane's way from one hangar to the other on its trailer (PLANE-1): wings on the stands (js/planetrip.js),
// the trailer behind the pickup to the hangar's lane, the body up the ramp on the winch, backed in under the crane for the wings, over
// Pass Road and under the bridge, and the reverse there.
//   planeHaul(to)     the whole way to hangar 'ws' or 'north', from wherever it was broken off (state.planeTrip says; each step is saved)
//   planeHaulStep(to) what is next: { key, run } or null when it stands there with its wings on
// Metres in the trailer's frame (js/planetrailer.js), units in the world.
//
// The trailer goes one way in each hangar's yard (planeYardWay): from where it is parked, crosswise in front of the lane, backwards round
// a quarter circle onto the lane (the body is loaded there: 'line'), and straight on back into the bay ('bay'). Forwards it goes the same way.
const PLANE_YARD = {
  ws: { park: [42.5, 22.9], front: 1, line: 6, bay: -16 },         // (front: which way along x the parked trailer looks; line, bay: z of its middle)
  north: { park: [36.4, -166], front: -1, line: -156, bay: -129.8 }
};
const PLANE_HAUL = { turn: 10, start: -6.3, on: PLANE_TRAILER.at, wheels: [0.55, -3.485], hook: [0.80, 0.365, 0], back: 1.96, speed: 1.1, winch: 0.16 };
const planeHaulNow = { hook: null, deck: null, key: '', m: null, ways: {}, climb: 0 };

function planeTrailer() { const v = trailerFor('airplane'); return v ? { v, m: vehicleMeshes[v.id] || null } : null; }
function planeTow() { return (state.vehicles || []).find(o => vehicleKindKey(o.name) === 'pickup' && !o.broken) || null; }
function planeHow() { const t = planeTripNow(); return t.how = t.how || { ramp: 0, racks: {}, jack: 1, chocks: { L: false, R: false }, straps: {} }; }
// A point of the trailer (metres) in the world
function planeT(x, y, z) { const m = planeTrailer().m; m.updateMatrixWorld(true); return m.localToWorld(new THREE.Vector3(x * 1.6, y * 1.6, z * 1.6)); }
function planeTSpot(x, z) { const p = planeT(x, 0, z); return { x: p.x, z: p.z }; }

// --- The way in a yard: [{ s, x, z, b, tx, tz, th }] the trailer's middle and turn, the pickup's place and heading (state.botRotY), every 0.1 units
function planeYardWay(H) {
      if (planeHaulNow.ways[H]) return planeHaulNow.ways[H];
      const Y = PLANE_YARD[H], h = PLANE_HALLS[H], X = h.lane(), R = PLANE_HAUL.turn, L = PLANE_TRAILER.tongue * 1.6, out = [], d = 0.1;
      const s1 = Math.abs(Y.park[0] - X) - R, s2 = s1 + R * Math.PI / 2, zc = Y.park[1] - h.out * R, s3 = s2 + Math.abs(zc - Y.line), s4 = s2 + Math.abs(zc - Y.bay);
      let th = null;
      for (let i = 0; i <= Math.round(s4 / d); i++) {
        const s = Math.min(s4, i * d), k = Math.max(0, Math.min(1, (s - s1) / (s2 - s1))) * Math.PI / 2;
        // (its front looks along x at first, out of the hangar at the end)
        const fx = Y.front * Math.cos(k), fz = h.out * Math.sin(k);
        const x = s <= s1 ? Y.park[0] - Y.front * s : X + Y.front * R * (1 - Math.sin(k)), z = s <= s1 ? Y.park[1] : s <= s2 ? zc + h.out * R * Math.cos(k) : zc - h.out * (s - s2);
        const bx = x + fx * L, bz = z + fz * L, w = Math.atan2(fx, fz);
        if (th === null) th = w;
        else {   // the ball drags the pickup's back end along: its rear axle rolls, it does not slide
          const q = out[out.length - 1], vx = bx - q.bx, vz = bz - q.bz; th -= (vx * Math.cos(th) - vz * Math.sin(th)) / PLANE_HAUL.back;
        }
        out.push({ s, x, z, b: Math.atan2(-fz, fx), bx, bz, th });
      }
      return (planeHaulNow.ways[H] = { pts: out, park: 0, line: s3, bay: s4 });
    }
function planeYardAt(H, s) {
      const P = planeYardWay(H).pts, f = Math.max(0, Math.min(P.length - 1, s / 0.1)), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, a = P[i], c = P[i + 1], mix = (p, q) => p + (q - p) * k, turn = (p, q) => p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * k;
      const b = turn(a.b, c.b), th = turn(a.th, c.th), L = PLANE_TRAILER.tongue * 1.6, x = mix(a.x, c.x), z = mix(a.z, c.z), bx = x + Math.cos(b) * L, bz = z - Math.sin(b) * L, hx = tripHitchX(planeTow());
      return { x, z, b, th, tx: bx - Math.sin(th) * hx, tz: bz - Math.cos(th) * hx };
    }
// Where on that way the trailer stands now (or null: not on it)
function planeYardS(H) {
      const T = planeTrailer(); if (!T) return null;
      let best = null, d = 1.2; for (const p of planeYardWay(H).pts) { const e = Math.hypot(p.x - T.v.x, p.z - T.v.z) + 2 * Math.abs(Math.atan2(Math.sin((T.v.rotY || 0) - p.b), Math.cos((T.v.rotY || 0) - p.b))); if (e < d) { d = e; best = p.s; } }
      return best;
    }
function planeTrailerHall() { const T = planeTrailer(); return T && T.v.z < -80 ? 'north' : 'ws'; }

// --- Every frame: the trailer's parts as the state says, the body where it is on the deck or the ramp
// How high the deck, the ramp or the ground is at x (metres over the ground under the trailer)
function planeDeckY(x) { const T = PLANE_TRAILER, foot = T.hinge[0] - 1.96; return x >= T.hinge[0] ? T.deck : x <= foot ? 0 : T.deck * (x - foot) / (T.hinge[0] - foot); }
function planeBodyOn(x) {   // its origin at x: { y, pitch }
      const [a, b] = PLANE_HAUL.wheels, ya = planeDeckY(x + a), yb = planeDeckY(x + b), p = Math.atan2(ya - yb, a - b); return { y: ya - Math.tan(p) * a, pitch: p };
    }
function planeHaulFrame() {
      const t = state.planeTrip; if (!t) return;
      const T = planeTrailer(), v = planeTripV(), vm = v && vehicleMeshes[v.id];
      if (vm && t.prop && vm.userData.prop && state.riding !== v.id) vm.userData.prop.rotation.x = Math.PI / 2 * t.prop;
      if (!T || !T.m || !T.m.userData.rack_L1) return;
      const u = T.m.userData;
      if (t.body === 'trailer' && vm) {
        const b = planeBodyOn(t.bodyX), p = planeT(t.bodyX, b.y, 0);
        vm.position.copy(p); vm.rotation.order = 'YXZ'; vm.rotation.set(0, T.v.rotY || 0, T.m.rotation.z + b.pitch); vm.updateMatrixWorld(true);
        v.x = p.x; v.z = p.z; v.rotY = T.v.rotY || 0;
      }
      let hook = null;
      if (planeHaulNow.hook) hook = planeHaulNow.hook(); else if (t.hook === 'body' && vm) hook = planePoint(planeRoot(v), ...PLANE_HAUL.hook);
      if (hook) { const q = T.m.worldToLocal(hook.clone()).divideScalar(1.6); hook = [q.x, q.y, q.z]; }
      const how = planeHow(), key = JSON.stringify([how, hook]);
      if (key !== planeHaulNow.key || planeHaulNow.m !== u.ramp) { planeHaulNow.key = key; planeHaulNow.m = u.ramp; planeTrailerSet(T.m, { ...how, hook }); }
    }
if (typeof updateVehicles === 'function') {
  const updateVehiclesBeforeHaul = updateVehicles;
  updateVehicles = function (t) { updateVehiclesBeforeHaul(t); try { planeHaulFrame(); } catch (e) { /* never break the frame */ } };
}
// He walks on its deck and its ramp, and steps up at its side where he climbs on (planeHaulNow.climb: the x he does it at)
function planeDeckFloor(x, z) {
      const T = state.planeTrip && planeHaulNow.deck; if (!T || !T.m) return null;
      const a = T.v.rotY || 0, dx = (x - T.v.x) / 1.6, dz = (z - T.v.z) / 1.6, X = dx * Math.cos(a) - dz * Math.sin(a), Z = Math.abs(dx * Math.sin(a) + dz * Math.cos(a)), W = 1.27;
      if (X > 3.6 || X < -5.6) return null;
      if (Z <= W && (X > PLANE_TRAILER.hinge[0] || planeHow().ramp > 0.9)) return T.m.position.y + planeDeckY(X) * 1.6;
      const e = Z - W; if (e > 0.52 || e < 0 || planeHaulNow.climb === null || Math.abs(X - planeHaulNow.climb) > 0.3) return null;
      const up = q => { const k = Math.max(0, Math.min(1, q)); return k * k * (3 - 2 * k); };
      return T.m.position.y + PLANE_TRAILER.deck * 1.6 * (0.5 * up((0.52 - e) / 0.16) + 0.5 * up((0.32 - e) / 0.16));
    }
if (typeof keloFloorAt === 'function') { const haulFloorBase = keloFloorAt; keloFloorAt = function (x, z) { const y = haulFloorBase(x, z), d = planeHaulNow.deck ? planeDeckFloor(x, z) : null; return d !== null && d > y ? d : y; }; }

// --- What he does at the trailer
function planeSay(title, say, emoji = '🚛') { state.moodEmoji = emoji; state.moodTitle = title; state.speechBubble = say; renderAllUI(); }
function planeSaved(set) { Object.assign(planeTripNow(), set); savePersistentBrainState(); }
// Straight along points he can walk (the deck, round the trailer's end), at his pace
async function planeWalk(pts) {
      for (const p of pts) {
        const a = { ...state.botPos }, L = Math.hypot(p.x - a.x, p.z - a.z); if (L < 0.05) continue;
        await planeFace(p);
        await keloTween(L * 560, k => { state.botPos = { x: a.x + (p.x - a.x) * k, z: a.z + (p.z - a.z) * k }; state.targetPos = { ...state.botPos }; });
      }
      return true;
    }
// Up onto the deck at its side at x (n: 'L' or 'R'), and down again
async function planeDeckUp(n, x, inTo) {
      const s = n === 'L' ? -1 : 1; if (!(await planeStepTo(planeTSpot(x, s * 1.95)))) return false;
      planeHaulNow.deck = planeTrailer(); planeHaulNow.climb = x;
      return planeWalk([planeTSpot(x, s * 1.05), ...(inTo || [])]);
    }
async function planeDeckDown(n, x, outBy) {
      const s = n === 'L' ? -1 : 1; await planeWalk([...(outBy || []), planeTSpot(x, s * 1.05), planeTSpot(x, s * 1.95)]);
      planeHaulNow.deck = null; planeHaulNow.climb = null; return true;
    }
const planeHaulGaps = [];
async function planeTWork(x, z, at, ms, say, low = false, during = null) {
      planeCrane.hand = 'r'; const ok = await planeWorkAt(planeTSpot(x, z), at, ms, say, low, during);
      planeHaulGaps.push([say, planeCrane.gap && +planeCrane.gap.toFixed(3)]); return ok;
    }
const planeEase = k => k * k * (3 - 2 * k);
// The ramp down (1) or up (0), by its left edge
async function planeRamp(to) {
      const how = planeHow(), from = how.ramp; if (from === to) return true;
      const at = () => { const r = planeTrailer().m.userData.ramp; r.updateWorldMatrix(true, false); return r.localToWorld(new THREE.Vector3(-0.72 * 1.6, 0, -1.15 * 1.6)); };
      const low = { get on() { return how.ramp > 0.55; } };
      const ok = await planeTWork(-3.95, -1.50, at, 2600, to ? 'Pins out, and the ramp down. Its springs carry most of it.' : 'Ramp up, pins in.', false, k => { how.ramp = from + (to - from) * planeEase(k); state.microPose = low.on ? 'strap_low' : 'normal'; });
      state.microPose = 'normal'; if (ok) planeSaved({}); return ok;
    }
// The rack posts' arms swung in for the wings, or folded back along the deck's edge
async function planeRacks(n, to) {
      const how = planeHow(), s = n === 'L' ? -1 : 1;
      for (const i of [1, 2]) {
        const key = n + i, from = how.racks[key] || 0; if (from === to) continue;
        if (!(await planeTWork(PLANE_TRAILER.posts[i - 1] + 0.05, s * 1.52, () => planeT(PLANE_TRAILER.posts[i - 1], 1.25, s * 1.16), 1300, to ? 'Rack arms swung in, pin dropped.' : 'Rack arms folded away.', false, k => { how.racks[key] = from + (to - from) * planeEase(k); }))) return false;
      }
      planeSaved({}); return true;
    }
// Chocks and strap on a main wheel, from the deck in front of it
async function planeWheelTie(n, on) {
      const how = planeHow(), s = n === 'L' ? -1 : 1, x = 2.2, A = [1.62, 0.72], strap = 'gear_' + n;
      if (Boolean(how.chocks[n]) === on && Boolean(how.straps[strap]) === on) return true;
      if (!(await planeDeckUp(n, x, [planeTSpot(x, s * A[1])]))) return false;
      const chock = async () => { await planeTWork(A[0], s * A[1], () => planeT(1.30, 0.70, s * 0.85), 1200, on ? 'Chocks tight against the tyre, front and back.' : 'Chocks out.', true); how.chocks[n] = on; };
      const tie = async () => {
        await planeTWork(A[0], s * A[1], () => planeT(1.60, 1.06, s * 1.10), 800, on ? 'This strap goes over the tyre.' : 'Ratchet open.', true); how.straps[strap] = 'hand';
        await planeTWork(A[0], s * A[1], () => planeT(1.42, 0.72, s * 0.85), 1700, on ? 'Over the tyre, hooked, click, click, click.' : 'Strap off and rolled up.', true); how.straps[strap] = on;
      };
      if (on) { await chock(); await tie(); } else { await tie(); await chock(); }
      planeSaved({}); return planeDeckDown(n, x, [planeTSpot(x, s * A[1])]);
    }
// The strap over the tail spring, from the ramp
async function planeTailTie(on) {
      const how = planeHow(); if (Boolean(how.straps.tail) === on) return true;
      if (!(await planeStepTo(planeTSpot(-6.0, -0.55)))) return false;
      planeHaulNow.deck = planeTrailer(); planeHaulNow.climb = null;
      await planeWalk([planeTSpot(-3.62, -0.45)]);
      await planeTWork(-3.58, -0.42, () => planeT(-2.97, 0.76, -0.28), 2000, on ? 'And one over the tail spring.' : 'Tail strap off.', true); how.straps.tail = on; planeSaved({});
      await planeWalk([planeTSpot(-6.0, -0.55)]); planeHaulNow.deck = null; return true;
    }
// Both straps over a wing in its racks
async function planeWingTie(n, on) {
      const how = planeHow(), s = n === 'L' ? -1 : 1;
      for (const [i, x] of [[1, 2.15], [2, -2.05]]) {
        const key = `wing_${n}${i}`; if (Boolean(how.straps[key]) === on) continue;
        if (!(await planeDeckUp(n, x))) return false;
        await planeTWork(x, s * 1.02, () => planeT(PLANE_TRAILER.posts[i - 1] + 0.10, 1.50, s * 0.74), 1900, on ? 'Strap over the wing, down to the rack. Snug.' : 'Wing strap off.'); how.straps[key] = on; planeSaved({});
        await planeDeckDown(n, x);
      }
      return true;
    }
// The propeller stood upright (1) or level again (0): beside the wings there is no room for it across
async function planeProp(to) {
      const t = planeTripNow(), v = planeTripV(), root = planeRoot(v), from = t.prop || 0; if (from === to) return true;
      const tip = () => { const a = Math.PI / 2 * (t.prop || 0); return planePoint(root, 1.86, 1.02 + 0.45 * Math.sin(a), -0.45 * Math.cos(a)); };
      planeCrane.hand = 'r'; const ok = await planeWorkAt(planeSpot(root, 2.18, -0.42), tip, 1500, to ? 'Propeller upright.' : 'Propeller level again.', false, k => { t.prop = from + (to - from) * planeEase(k); });
      planeHaulGaps.push(['prop', planeCrane.gap && +planeCrane.gap.toFixed(3)]); planeSaved({}); return ok;
    }
// The winch's hook from the headboard to the airplane, on foot over the deck and down the ramp, or home again
async function planeHook(on) {
      const t = planeTripNow(), root = planeRoot(planeTripV()); if ((t.hook === 'body') === on) return true;
      const T = PLANE_TRAILER, grip = () => keloGroup.localToWorld(keloPalmLocal(keloRightHand, new THREE.Vector3())), S = t.body === 'trailer' ? t.bodyX : PLANE_HAUL.start, by = [S + 1.28, -0.52], foot = planeTSpot(-6.2, -0.75), head = planeTSpot(2.55, -0.42);
      planeHaulNow.climb = null;
      const atBody = () => planePoint(root, ...PLANE_HAUL.hook), atHome = () => planeT(T.hook[0] - 0.06, T.hook[1], 0);
      if (S < -4) {
        if (!(await planeStepTo(on ? planeTSpot(-6.2, -1.3) : planeTSpot(-6.2, -1.3)))) return false;
        planeHaulNow.deck = planeTrailer();
        if (on) { await planeWalk([planeTSpot(-5.3, -1.0), planeTSpot(-3.0, -0.55), head]); await planeTWork(2.55, -0.42, atHome, 700, 'Winch in free spool, hook in hand.', true); }
        else { await planeWalk([planeTSpot(...by)]); await planeTWork(...by, atBody, 900, 'Hook off.', true); }
        planeHaulNow.hook = grip; t.hook = 'hand';
        await planeWalk(on ? [planeTSpot(-3.0, -0.60), planeTSpot(...by)] : [planeTSpot(-3.0, -0.60), head]);
        planeHaulNow.hook = null; t.hook = on ? 'body' : null;
        await planeTWork(...(on ? by : [2.55, -0.42]), on ? atBody : atHome, 900, on ? 'Hook on its front cross tube.' : 'Rope wound in, hook home.', true);
        planeSaved({}); await planeWalk(on ? [planeTSpot(-5.3, -1.0), planeTSpot(-6.2, -1.3)] : [planeTSpot(-3.0, -0.55), planeTSpot(-5.3, -1.0), planeTSpot(-6.2, -1.3)]);
        planeHaulNow.deck = null; return true;
      }
      // (up on the deck the hook is an arm's length from the winch)
      if (!(await planeDeckUp('L', 2.75, [planeTSpot(2.75, -0.5)]))) return false;
      await planeTWork(1.95, -0.55, on ? atHome : atBody, 900, on ? 'Hook out again.' : 'Hook off. The straps have it.', true); t.hook = on ? 'body' : null; planeSaved({});
      return planeDeckDown('L', 2.75, [planeTSpot(2.75, -0.5)]);
    }
// The winch pulls the body up the ramp onto the deck (up), or lets it down
async function planeWinch(up) {
      const t = planeTripNow(), v = planeTripV(), T = planeTrailer(), a = t.body === 'trailer' ? t.bodyX : PLANE_HAUL.start, b = up ? PLANE_HAUL.on : PLANE_HAUL.start;
      if (!(await planeStepTo(planeTSpot(3.82, -0.85)))) return false;
      tripStateNow().loads[T.v.id] = v.id; t.body = 'trailer'; t.bodyX = a;
      const L = Math.abs(b - a);
      const ok = await planeTWork(3.82, -0.85, () => planeT(3.50, 1.08, -0.62), L / PLANE_HAUL.winch * 1000, up ? 'Winch in, slowly. Up the ramp she comes.' : 'Winch out, slowly. Down she rolls.', false, k => { t.bodyX = a + (b - a) * planeEase(k); });
      if (!ok) return false;
      if (!up) { planeHaulFrame(); const p = planeTSpot(b, 0); delete tripStateNow().loads[T.v.id]; Object.assign(v, { x: p.x, z: p.z, rotY: T.v.rotY || 0 }); t.body = planeTrailerHall(); delete t.bodyX; }
      delete vsShapes[v.id]; planeSaved({}); return true;
    }

// --- The rig in the yard and on the road
// Every thing that stands on the lane from the bay to its line drives off first (not his airplane, the trailer and the pickup)
async function planeLaneFree(H) {
      if (typeof smMakeWay !== 'function') return true;
      const Y = PLANE_YARD[H], X = PLANE_HALLS[H].lane(), own = new Set([planeTripV(), (planeTrailer() || {}).v, planeTow()].filter(Boolean).map(o => o.id)), o = PLANE_HALLS[H].out;
      const z0 = Y.bay - o * 7, z1 = Y.line + o * 16, lane = [{ x: X, z: (z0 + z1) / 2, ux: 0, uz: 1, hl: Math.abs(z1 - z0) / 2, hw: 2.9, y0: -50, y1: 50 }];
      const inWay = () => { const near = []; vsVehiclesNear(lane[0].x, lane[0].z, lane[0].hl + 3, own, near); return [...vsTouches(lane, near, 0).keys()].map(w => w.id).filter(id => (state.vehicles || []).some(q => q.id === id)); };
      return smMakeWay(inWay, (x, z, r) => Math.abs(x - X) > 9 + r || (z - z1) * o > 6 + r, 'my airplane');
    }
async function planeHitched() {
      const T = planeTrailer(), tow = planeTow(), h = tripStateNow().hitch; const L = PLANE_TRAILER.tongue * 1.6, a = T.v.rotY || 0, c = tow.rotY || 0, hx = tripHitchX(tow), at = state.riding === tow.id ? state.botPos : tow;
      // (hitched, and the ball under the coupler: after a reload on the road the pickup may stand where it was last left)
      const off = Math.hypot(at.x + Math.cos(c) * hx - T.v.x - Math.cos(a) * L, at.z - Math.sin(c) * hx - T.v.z + Math.sin(a) * L);
      if (h && h.tow === tow.id && h.trailer === T.v.id) { if (state.riding === tow.id || off < 0.8) return true; tripUnhitch(); }
      if ((await tripHitchUp(tow, T.v)) === false) return false;
      planeHow().jack = 0; planeSaved({}); return true;
    }
// Along the yard's way to s: the trailer on its line, the pickup where the ball takes it. False: something stands in the way for good
async function planeYardGo(H, s1, say) {
      const T = planeTrailer(), tow = planeTow(), s0 = planeYardS(H); if (s0 === null) return false;
      if (Math.abs(s1 - s0) < 0.15) return true;
      if (!(await planeHitched()) || !(await tripBoard(tow, 'Moving the airplane trailer'))) return false;
      planeSay(s1 > s0 ? 'Backing the airplane trailer up' : 'Pulling the airplane trailer out', say);
      tripSetRiding(tow, 0.4);
      const V = PLANE_HAUL.speed, len = Math.abs(s1 - s0), ms = (len / V + 1.2) * 1000, dir = Math.sign(s1 - s0);
      // (eased in and out over 1.2 s; from where it really stands onto its line within the first two units)
      const go = m => { const q = m / 1000, e = 1.2, full = len / V + e; if (q >= full) return len; return q < e ? V * q * q / (2 * e) : q > full - e ? len - V * (full - q) ** 2 / (2 * e) : V * (q - e / 2); };
      const w0 = planeYardAt(H, s0), off = { x: T.v.x - w0.x, z: T.v.z - w0.z, b: Math.atan2(Math.sin((T.v.rotY || 0) - w0.b), Math.cos((T.v.rotY || 0) - w0.b)), h: Math.atan2(Math.sin(state.botRotY - w0.th), Math.cos(state.botRotY - w0.th)) };
      const L = PLANE_TRAILER.tongue * 1.6, hx = tripHitchX(tow);
      const pose = m => {
        const g = go(m), w = planeYardAt(H, s0 + dir * g), k = Math.max(0, 1 - g / Math.min(3, len)), e = k * k * (3 - 2 * k), x = w.x + off.x * e, z = w.z + off.z * e, b = w.b + off.b * e, th = w.th + off.h * e;
        return { b, th, tr: { x, z }, x: x + Math.cos(b) * L - Math.sin(th) * hx, z: z - Math.sin(b) * L - Math.cos(th) * hx, rotY: th - Math.PI / 2 };
      };
      const ran = vsClock(tow, pose); let ok = true;
      for (;;) {
        if (ran.over()) { ok = false; break; }
        const m = Math.min(ms, ran()), p = pose(m);
        Object.assign(T.v, { x: p.tr.x, z: p.tr.z, rotY: p.b }); state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos }; state.botRotY = p.th;
        if (m >= ms) break; await keloNextFrame();
      }
      Object.assign(tow, { x: state.botPos.x, z: state.botPos.z, rotY: state.botRotY - Math.PI / 2 }); savePersistentBrainState();
      return ok;
    }
// Out of the seat, the brake on, where the rig stands
async function planeOut() {
      const tow = planeTow(); if (!tow || state.riding !== tow.id) return true;
      const x = state.botPos.x, z = state.botPos.z; await tripExitVehicle(tow); Object.assign(tow, { x, z }); renderVehicles3D(); return true;   // (not rounded to 10 cm: the hitch is on the ball)
    }
// Over the road from one yard to the other's parking place
async function planeRoad(H) {
      const tow = planeTow(), Y = PLANE_YARD[H], L = PLANE_TRAILER.tongue * 1.6, hx = tripHitchX(tow); if (!(await planeHitched())) return false;
      planeSay('Towing his airplane', H === 'north' ? 'Over the pass to the north yard, wide in the bends. Under the bridge there is room: the wings are off.' : 'Home over the pass, wide in the bends.');
      const x = Y.park[0] + Y.front * (L - hx), h = Y.front * Math.PI / 2;
      return rigTow(tow, [0, 2, 4, 6].flatMap((d, i) => [14, 10, 7].map((run, j) => ({ x: x + Y.front * d, z: Y.park[1], h, run, cost: i * 2 + j * 3 }))), 'Towing his airplane over the pass');
    }

// --- A wing from its stand into the trailer's racks, or back, by the crane of the hangar it is in
function planeWingShift(H, n, toTrailer) {
      const h = planeWingHold(n), m = planeTrailer().m; m.updateMatrixWorld(true);
      const S = planeWingOnStand(H, n), P = planeWingOnTrailer(n), Q = { p: m.localToWorld(P.p.clone().multiplyScalar(1.6)), q: m.getWorldQuaternion(new THREE.Quaternion()).multiply(P.q) };
      const mid = w => h.clone().multiplyScalar(1.6).applyQuaternion(w.q).add(w.p), a = mid(S), c = mid(Q), y = WORKSHOP_PAD_Y + 0.12 + 5.6, b = planeStandAt(H, n).b, one = p => ({ p, k1: 1, k2: 1, b });
      const way = [one(a), one(a.clone().setY(y)), one(c.clone().setY(y)), one(c)]; return toTrailer ? way : way.reverse();
    }
async function planeWingRack(H, n, toTrailer) {
      const t = planeTripNow(), root = planeRoot(planeTripV()), wing = root.userData.wings[n], s = n === 'L' ? -1 : 1, from = toTrailer ? 'stand:' + H : 'trailer'; if (t.wings[n] !== from) return true;
      if (toTrailer) { if (!(await planeRacks(n, 1))) return false; } else if (!(await planeWingTie(n, false))) return false;
      const rig = await planeTakeCrane(H); if (!rig) return false;
      const way = planeWingShift(H, n, toTrailer), side = n === 'L' ? 'left' : 'right'; planeSay(toTrailer ? `Lifting the ${side} wing onto the trailer` : `Lifting the ${side} wing off the trailer`, `Hook over the ${side} wing.`, '🏗️');
      if (!planeCraneReaches(rig, way) || !(await planeHookTo(rig, way[0].p))) { state.speechBubble = 'The crane does not reach that far. The trailer has to stand better.'; return false; }
      if (toTrailer) { const g = planeStand(H, n), by = (x, z) => { const p = g.localToWorld(new THREE.Vector3(x * 1.6, 0, z * 1.6)); return { x: p.x, z: p.z }; }; await planeWorkAt(by(0, s * 0.95), () => g.localToWorld(new THREE.Vector3(0, 1.3 * 1.6, s * 0.10 * 1.6)), 2000, 'Slings round the wing and up to the hook.'); }
      else await planeTWork(0.1, s * 1.55, () => planeT(0.1, 1.35, s * 0.85), 2000, 'Slings round the wing and up to the hook.');
      planeCrane.wing = n; let done = false;
      try {
        await planeStepTo(planeTSpot(-4.6, s * 2.9)); state.speechBubble = toTrailer ? 'Up, over, and down into its rack. Gently.' : 'Up, over, and down onto its stand.'; renderAllUI();
        done = await planeWingCarry(rig, wing, n, way);
      } finally {
        if (done) t.wings[n] = toTrailer ? 'trailer' : 'stand:' + H;
        wing.userData.hung = null; planeCrane.wing = null; planeSlingsDraw(null); planeTripDress(); const T = planeTrailer(); delete vsShapes[T.v.id]; savePersistentBrainState();
      }
      if (done) await planeCraneGo(rig, { d: wsCraneSafeDrop(rig, 0) });
      if (done && toTrailer) return planeWingTie(n, true);
      return done && planeRacks(n, 0);
    }

// --- Where it is and what comes next
function planeSite(H) {
      const n = H === 'north' ? 3 : 1, bay = workshopAssemblyBay(n), fp = buildFootprint('ultralight'), o = PLANE_HALLS[H].out, over = Math.max(0, fp.length - (bay.d || fp.length)) / 2;
      return { x: bay.x, z: bay.z + o * -1 * fp.centerX + o * over, rotY: -o * Math.PI / 2, floorY: Number.isFinite(bay.y) ? bay.y : null, bay: n, bayKey: bay.key, door: bay.door || null, outside: bay.outside || null, name: n === 1 ? 'build bay 1 in his hangar' : 'build bay 3 in his big hangar', inWorkshop: true };
    }
function planeBodyHall() { const t = planeTripNow(), v = planeTripV(); if (t.body === 'trailer') return 'trailer'; return v && v.z < -80 ? 'north' : 'ws'; }
function planeHaulStep(to) {
      const t = planeTripNow(), at = planeBodyHall(), W = ['L', 'R'], how = planeHow(), w = n => t.wings[n], H = planeTrailerHall(), way = planeYardWay(H), s = planeYardS(H), v = planeTripV();
      const on = p => s !== null && Math.abs(s - way[p]) < 0.6, step = (key, run) => ({ key, run }), go = (p, say) => step('yard-' + p, async () => (await planeYardGo(H, way[p], say)) && planeOut());
      const crane = async f => { const ok = await f(); await planeReturnCrane(); return ok; };
      if (at === to) {
        const off = W.filter(n => w(n) !== 'on');
        if (tripStateNow().hitch && tripStateNow().hitch.trailer === planeTrailer().v.id && H === to && !on('park')) return step('park', async () => (await planeYardGo(H, way.park, 'Trailer out of the way, back to its place.')) && planeOut());
        if (planeHow().jack === 0 && on('park')) return step('unhitch', async () => { await planeOut(); await planeTWork(4.4, -0.70, () => planeT(4.42, 0.93, -0.05), 1600, 'Jockey wheel down, coupler off the ball.', false, k => { how.jack = k; }); how.jack = 1; tripUnhitch(); planeSaved({}); return true; });
        if (Math.hypot(v.x - planeSite(to).x, v.z - planeSite(to).z) > 0.4) return step('push-in', async () => { const S = planeSite(to); return (await pushPlane(v, { x: S.x, z: S.z }, 'Pushing his airplane back into the hangar', [planeTrailer().v.id])) !== false; });
        if (off.length) return step('wing-on-' + off[0], () => crane(async () => { for (const n of off) if (!(await planeWingFit(to, n))) return false; return true; }));
        if (t.prop) return step('prop-level', () => planeProp(0));
        return null;
      }
      if (at !== 'trailer') {
        const off = W.filter(n => w(n) === 'on');
        if (off.length) return step('wing-off-' + off[0], () => crane(async () => { for (const n of off) if (!(await planeWingOff(at, n))) return false; return true; }));
        if (H !== at) return step('fetch-trailer', () => planeRoad(at));
        if (s === null) return step('trailer-to-yard', () => planeRoad(at));
        if (!on('line')) return step('yard-line', async () => (await planeLaneFree(at)) && (await planeYardGo(H, way.line, 'Back... back... round onto the hangar\'s lane.')) && planeOut());
        if (!how.ramp) return step('ramp-down', () => planeRamp(1));
        const p = planeTSpot(PLANE_HAUL.start, 0);
        if (Math.hypot(v.x - p.x, v.z - p.z) > 0.12) return step('push-out', async () => (await pushPlane(v, p, 'Pushing his airplane out of the hangar', [planeTrailer().v.id])) !== false);
        if (t.prop !== 1) return step('prop-up', () => planeProp(1));
        if (t.hook !== 'body') return step('hook-on', () => planeHook(true));
        return step('winch-up', () => planeWinch(true));
      }
      const there = H === to, trail = W.filter(n => w(n) === 'trailer'), stands = W.filter(n => /^stand/.test(w(n)));
      const tied = n => how.straps['gear_' + n] && how.chocks[n];
      if (!there || trail.length) {
        if (t.bodyX < PLANE_HAUL.on - 0.01) return step('winch-up', () => planeWinch(true));
        if (!how.straps.tail && how.ramp) return step('tail-on', () => planeTailTie(true));
        if (!(tied('L') && tied('R'))) return step('wheels-on', async () => (await planeWheelTie('L', true)) && planeWheelTie('R', true));
        if (t.hook === 'body') return step('hook-off', () => planeHook(false));
        if (how.ramp) return step('ramp-up', () => planeRamp(0));
      }
      if (!there) {
        if (stands.length) {
          if (!on('bay')) return go('bay', 'Straight back under the crane, easy.');
          return step('wing-load-' + stands[0], () => crane(async () => { for (const n of stands) if (!(await planeWingRack(H, n, true))) return false; return true; }));
        }
        for (const n of W) if (!how.straps[`wing_${n}1`] || !how.straps[`wing_${n}2`]) return step('wing-tie-' + n, () => planeWingTie(n, true));
        if (s !== null && !on('park')) return step('pull-out', () => planeYardGo(H, way.park, 'Out of the hangar and round, nice and wide.'));
        return step('road', () => planeRoad(to));
      }
      if (trail.length) {
        if (s === null) return step('road', () => planeRoad(to));
        if (!on('bay')) return step('back-in', async () => (await planeLaneFree(to)) && (await planeYardGo(H, way.bay, 'Round, and back into the hangar, under the crane.')) && planeOut());
        return step('wing-unload-' + trail[0], () => crane(async () => { for (const n of trail) if (!(await planeWingRack(H, n, false))) return false; return true; }));
      }
      if (!on('line')) return go('line', 'Out of the hangar again, to let her down.');
      if (!how.ramp) return step('ramp-down', () => planeRamp(1));
      if (how.straps.tail) return step('tail-off', () => planeTailTie(false));
      if (t.hook !== 'body') return step('hook-on', () => planeHook(true));
      if (tied('L') || tied('R') || how.chocks.L || how.chocks.R) return step('wheels-off', async () => (await planeWheelTie('L', false)) && planeWheelTie('R', false));
      return step('winch-down', () => planeWinch(false));
    }
// After the winch has let it down: the hook comes home and the ramp up, whichever way the trip went on
function planeAfterStep() {
      const t = planeTripNow(), how = planeHow();
      if (planeBodyHall() === 'trailer') return null;
      if (t.hook === 'body' && t.to === planeBodyHall()) return { key: 'hook-home', run: () => planeHook(false) };
      if (how.ramp && t.to === planeBodyHall()) return { key: 'ramp-up', run: () => planeRamp(0) };
      return null;
    }
async function planeHaul(to, each = null) {
      const t = planeTripNow(); if (!planeTripV() || !planeTrailer() || !planeTow()) return false;
      planeSaved({ to });
      let last = null;
      for (let n = 0; n < 60; n++) {
        const s = planeAfterStep() || planeHaulStep(to); if (!s) break;
        if (s.key === last) return false;   // (it did not get on)
        t.stage = s.key; if (each) await each(s.key);
        if (!(await s.run())) { savePersistentBrainState(); return false; }
        last = s.key;
      }
      const p = builtAirplane().p, S = planeSite(to); p.site = S; Object.assign(planeTripV(), { x: S.x, z: S.z, rotY: S.rotY }); delete t.to; delete t.stage; planeSaved({}); renderVehicles3D(); return true;
    }

// --- Where it flies from, and where he keeps it
const PLANE_HALL_NAMES = { ws: 'the Workshop\'s hangar', north: 'the big hangar in the north yard' };
// Is that hangar's bay free for it: no unfinished build and no other aircraft in it?
function planeBayFree(H) {
      const n = H === 'north' ? 3 : 1, mine = planeTripV(), b = workshopAssemblyBay(n);
      if ((state.buildProjects || []).some(q => q.vehicleId !== (mine && mine.id) && q.site && q.site.inWorkshop && q.site.bay === n && !['finished', 'complete', 'abandoned'].includes(q.status))) return false;
      return !(state.vehicles || []).some(q => q !== mine && (vehicleTypeFor(q.name) || {}).mode === 'air' && Math.abs(q.x - b.x) < b.w / 2 && Math.abs(q.z - b.z) < b.d / 2);
    }
// What the trip needs and he has not got is asked for at the Post Office. True when he has it all
function planeGear() {
      const need = [];
      if (!planeTrailer()) need.push({ item: TRAILER_KINDS.find(k => k.key === 'aircraft trailer').ask, category: 'vehicle', why: 'With its wings on my airplane does not fit under the bridge on Pass Road. On a trailer with a winch, wing racks and wing stands it does, and the field in the north yard is where I want to fly from.' });
      if (!planeTow()) need.push({ item: 'A pickup truck with a tow hitch', category: 'vehicle', why: 'To tow my airplane on its trailer over the pass.' });
      for (const m of need) if (!state.requestsToUser.some(r => !r.fulfilled && !r.declined && r.requestedGear === m.item) && !state.mailbox.some(q => q.name === m.item)) addItemRequest(m.item, m.category, m.why, 'Planning a flight');
      return !need.length;
    }
// Under way on its trailer, or with a wing off?
function planeApart() { const t = state.planeTrip; return Boolean(t && ((t.wings && ['L', 'R'].some(n => t.wings[n] !== 'on')) || t.body === 'trailer' || t.to)); }
// Before a flight: over to the field when he has the trailer (without it he flies from the Workshop's apron as before)
async function planeToField() {
      const t = planeTripNow(); if (planeBodyHall() === 'north' && !planeApart()) return true;
      const gear = planeGear(); if (!gear) { if (!planeApart()) return true; planeSay('Waiting for the trailer', 'My airplane is in pieces and I need its trailer and the pickup to go on.'); return 'not-ready'; }
      if (planeApart() && t.to && t.to !== 'north' && !(await planeHaul(t.to))) return false;
      if (planeBodyHall() === 'north' && !planeApart()) return true;
      if (!planeApart() && !planeBayFree('north')) { planeSay('No room in the big hangar', 'Bay 3 in the big hangar is taken, so today I fly from here.'); return true; }
      return planeHaul('north');
    }
// After a flight from the field: it stays there, or comes home. He says why
function planeParkChoice() {
      if (state.planeParkAsk) return { to: state.planeParkAsk, why: state.planeParkAsk === 'ws' ? 'I was asked to keep it at the Workshop.' : 'I was asked to keep it in the north yard.' };
      const v = planeTripV();
      if (!planeBayFree('north')) return { to: 'ws', why: 'I need bay 3 in the big hangar for a build, so it goes home.' };
      if (!planeBayFree('ws')) return { to: 'north', why: 'Bay 1 at the Workshop is taken by a build, and here it is steps from the field.' };
      if (v && (v.wear || 0) >= 60) return { to: 'ws', why: 'It is due for a proper look-over, and my tools and the machines are at the Workshop.' };
      return { to: 'north', why: 'It stays here: the field is right outside the door, and next time I only push it out.' };
    }
async function planeParkAfterFlight() {
      if (planeBodyHall() !== 'north' || planeApart()) return true;
      const c = planeParkChoice(), t = planeTripNow(); t.why = c.why; delete state.planeParkAsk; planeSay('Putting his airplane away', c.why, '✈️'); await sleepPace(2500);
      return c.to === 'ws' && planeGear() ? planeHaul('ws') : true;
    }
// "Park your airplane in the north yard", "bring the plane back to the Workshop"
function planeParkAsk(m) {
      if (!/\b(air ?plane|plane|ultra-?light|aircraft)\b/i.test(m) || !/\b(park|keep|store|bring|take|tow|haul|move|put)\b/i.test(m) || !builtAirplane()) return null;
      return /\b(north|big hangar|runway|field)\b/i.test(m) ? 'north' : /\b(workshop|home|back)\b/i.test(m) ? 'ws' : null;
    }
function planeParkAnswer(to, visitor) {
      const at = planeBodyHall();
      if (at === to && !planeApart()) return sayToVisitor(`It's already there, ${visitor}: my airplane stands in ${PLANE_HALL_NAMES[to]}.`, visitor);
      if (!planeGear()) return sayToVisitor(`I'd like to, ${visitor}, but its wings have to come off for the bridge, and I still need its trailer and a pickup. I've asked for them at the Post Office.`, visitor);
      if (!planeApart() && !planeBayFree(to)) return sayToVisitor(`There's no room, ${visitor}: the bay in ${PLANE_HALL_NAMES[to]} is taken.`, visitor);
      sayToVisitor(`Okay ${visitor}! Wings off, on the trailer, and over the pass to ${PLANE_HALL_NAMES[to]}. It takes a while.`, visitor);
      doWhenFree(() => planeMove(to), { key: 'move-plane' });
    }
async function planeMove(to) {
      if (tripBusy()) return false;
      state.isPracticing = true;
      try { const t = planeTripNow(); if (planeApart() && t.to && t.to !== to && !(await planeHaul(t.to))) return false; return await planeHaul(to); } finally { state.isPracticing = false; state.microPose = 'normal'; if (state.riding) await tripExitVehicle(state.vehicles.find(o => o.id === state.riding)); }
    }
function planeFieldSay() { return !planeTrailer() || !planeTow() ? 'Preflight, then up over the lake.' : planeBodyHall() === 'north' && !planeApart() ? 'Preflight, then up over the runway field.' : 'First it goes over the pass on its trailer, then up over the runway field.'; }
// A new airplane trailer is brought to the shore in front of the hangar's lane, where it is backed from
if (typeof parkNewTrailer === 'function') {
  const parkNewTrailerBeforePlane = parkNewTrailer;
  parkNewTrailer = function (v) {
      const k = v && trailerKindOf(v.name); if (!k || k.key !== 'aircraft trailer') return parkNewTrailerBeforePlane(v);
      if (state.planeTrip && state.planeTrip.how) return;   // (it stands where he left it)
      const Y = PLANE_YARD.ws; Object.assign(v, { x: Y.park[0], z: Y.park[1], rotY: Y.front > 0 ? 0 : Math.PI });
    };
}
