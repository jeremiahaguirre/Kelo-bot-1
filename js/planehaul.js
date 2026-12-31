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
  north: { park: [36.4, -168], front: -1, line: -156, bay: -129.8 }
};
const PLANE_HAUL = { turn: 10, start: -6.3, on: PLANE_TRAILER.at, wheels: [0.55, -3.485], hook: [0.80, 0.365, 0], back: 1.96, speed: 2, ahead: 3.2, lean: 0.26, winch: 0.16, road: 9 };   // (backing 4.5 km/h, pulling ahead in the yard 7, on the road up to 20)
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
      const Y = PLANE_YARD[H]; return (planeHaulNow.ways[H] = planeWayFrom(H, { x: Y.park[0], z: Y.park[1], b: Y.front > 0 ? 0 : Math.PI }, null));
    }
// From any place it was towed to: straight back to where its line meets the lane, round a quarter circle or so there, and into the bay. null: no room for that
function planeWayFrom(H, from, th) {
      const Y = PLANE_YARD[H], out = PLANE_HALLS[H].out, X = PLANE_HALLS[H].lane(), L = PLANE_TRAILER.tongue * 1.6, d = 0.1, dx = -Math.cos(from.b), dz = Math.sin(from.b), far = (X - from.x) / dx;
      if (!(far > 0) || Math.abs(dx) < 0.3) return null;
      const C = { x: X, z: from.z + dz * far }, turn = Math.acos(Math.max(-1, Math.min(1, -dz * out))), tan = Math.tan(turn / 2), R = Math.min(PLANE_HAUL.turn, (far - 0.05) / tan); if (R < 7.5) return null;
      const s1 = far - R * tan, s2 = s1 + R * turn, zc = C.z - out * R * tan, s3 = s2 + (zc - Y.line) * out, s4 = s2 + (zc - Y.bay) * out, P = [];
      const p1 = { x: from.x + dx * s1, z: from.z + dz * s1 }, a0 = Math.atan2(dz, dx), w = Math.atan2(Math.sin(Math.atan2(-out, 0) - a0), Math.cos(Math.atan2(-out, 0) - a0)), sg = Math.sign(w);
      for (let i = 0; i <= Math.round(s4 / d); i++) {
        const s = Math.min(s4, i * d); let x, z, a;
        if (s <= s1) { x = from.x + dx * s; z = from.z + dz * s; a = a0; }
        else if (s <= s2) { a = a0 + sg * (s - s1) / R; x = p1.x + sg * R * (Math.sin(a) - Math.sin(a0)); z = p1.z - sg * R * (Math.cos(a) - Math.cos(a0)); }
        else { x = X; z = zc - out * (s - s2); a = Math.atan2(-out, 0); }
        const fx = -Math.cos(a), fz = -Math.sin(a), bx = x + fx * L, bz = z + fz * L;   // (its front looks away from where it goes)
        if (th === null) th = Math.atan2(fx, fz);
        else if (P.length) {   // the ball drags the pickup's back end along: its rear axle rolls, it does not slide
          const q = P[P.length - 1], vx = bx - q.bx, vz = bz - q.bz; th -= (vx * Math.cos(th) - vz * Math.sin(th)) / PLANE_HAUL.back;
        }
        P.push({ s, x, z, b: Math.atan2(-fz, fx), bx, bz, th });
      }
      return { pts: P, park: 0, line: s3, bay: s4, turned: s2 };
    }
function planeYardAt(H, s, W = planeYardWay(H)) {
      const P = W.pts, f = Math.max(0, Math.min(P.length - 1, s / 0.1)), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, a = P[i], c = P[i + 1], mix = (p, q) => p + (q - p) * k, turn = (p, q) => p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * k;
      const b = turn(a.b, c.b), th = turn(a.th, c.th), L = PLANE_TRAILER.tongue * 1.6, x = mix(a.x, c.x), z = mix(a.z, c.z), bx = x + Math.cos(b) * L, bz = z - Math.sin(b) * L, hx = tripHitchX(planeTow());
      return { x, z, b, th, tx: bx - Math.sin(th) * hx, tz: bz - Math.cos(th) * hx };
    }
// Where on that way the trailer stands now (or null: not on it)
function planeYardS(H) {
      const T = planeTrailer(); if (!T) return null;
      let best = null, d = 1.2; for (const p of planeYardWay(H).pts) { const e = Math.hypot(p.x - T.v.x, p.z - T.v.z) + 2 * Math.abs(Math.atan2(Math.sin((T.v.rotY || 0) - p.b), Math.cos((T.v.rotY || 0) - p.b))); if (e < d) { d = e; best = p.s; } }
      return best;
    }
// Brought near by road but not onto that way: the way back from there
function planeYardJoin(H) {
      const T = planeTrailer(), tow = planeTow(), b = T.v.rotY || 0, h = state.riding === tow.id ? state.botRotY : (tow.rotY || 0) + Math.PI / 2, Y = PLANE_YARD[H]; if (Math.hypot(T.v.x - Y.park[0], T.v.z - Y.park[1]) > 32) return null;
      return planeWayFrom(H, { x: T.v.x, z: T.v.z, b }, b + Math.PI / 2 + Math.atan2(Math.sin(h - b - Math.PI / 2), Math.cos(h - b - Math.PI / 2)));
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
      // (the propeller as he left it; from the airplane's own model: after a reload the vehicle round it did not name it, and it was drawn level, in his way)
      // (the pickup's own place goes along while he tows: a save on the road had it at the last stop, and after a reload it stood far behind the trailer)
      const w = state.riding && T && planeTow(), h = w && state.tripState && state.tripState.hitch; if (h && w.id === state.riding && h.tow === w.id && h.trailer === T.v.id) { w.x = state.botPos.x; w.z = state.botPos.z; w.rotY = state.botRotY - Math.PI / 2; }
      const root = vm && state.riding !== v.id && (t.prop || t.propA !== undefined) ? planeRoot(v) : null; if (root && root.userData.prop) root.userData.prop.rotation.x = t.propA ?? PLANE_HAUL.lean;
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
  updateVehicles = function (t) { updateVehiclesBeforeHaul(t); try { planeHallLight(); planeHaulFrame(); } catch (e) { /* never break the frame */ } };
}
// The big hangar's high-bay lamps are on while he is in there. Their light is the one real lamp the north building keeps for the place he works at (he is never
// in both, js/workshopnorth.js wnLampAt), hung over the build bay he is at (2.5 times the smaller hangar's: twice the hall, two rows of fittings): no lamp more in the scene
let planeHallLit = false;
function planeHallLight() {
      const g = typeof wnBuilt !== 'undefined' && wnBuilt.north, lamp = g && g.userData.lamp; if (!lamp || !state.botPos) return;
      const H = NORTH_HANGAR, p = state.botPos, L = KELO_LIGHTING.lamps, taken = (typeof wnJobTrip !== 'undefined' && wnJobTrip.active) || (typeof shopVisit !== 'undefined' && shopVisit && shopVisit.active);
      if (!taken && Math.abs(p.x - H.x) < H.w / 2 && Math.abs(p.z - H.z) < H.d / 2) {
        const b = p.x > H.x ? workshopAssemblyBay(3) : workshopAssemblyBay(4), at = b || H;
        lamp.position.set(at.x - g.position.x, 9 - g.position.y, at.z - g.position.z); lamp.distance = L.hangarBay.distance; lamp.decay = L.hangarBay.decay; lamp.intensity = 2.5 * L.hangarBay.intensity * (state.roofCutaway ? 0.68 : 1);
        if (wnLightMat) wnLightMat.emissiveIntensity = 1.4; planeHallLit = true;
      } else if (planeHallLit) {
        planeHallLit = false; lamp.distance = L.workshopBay.distance; lamp.decay = L.workshopBay.decay; if (!taken) lamp.intensity = 0;
        if (typeof wsUpdateLighting === 'function') wsUpdateLighting();
      }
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
        await keloTween(L * 450, k => { state.botPos = { x: a.x + (p.x - a.x) * k, z: a.z + (p.z - a.z) * k }; state.targetPos = { ...state.botPos }; });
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
async function planeTWork(x, z, at, ms, say, low = false, during = null, hand = 'r') {
      planeCrane.hand = hand; const ok = await planeWorkAt(planeTSpot(x, z), at, ms, say, low, during);
      planeHaulGaps.push([say, planeCrane.gap && +planeCrane.gap.toFixed(3)]); return ok;
    }
const planeEase = k => k * k * (3 - 2 * k);
// The ramp down (1) or up (0), by its left edge
async function planeRamp(to) {
      const how = planeHow(), from = how.ramp; if (from === to) return true;
      const at = () => { const r = planeTrailer().m.userData.ramp; r.updateWorldMatrix(true, false); return r.localToWorld(new THREE.Vector3(-0.50 * 1.6, 0, -1.16 * 1.6)); };
      const low = { get on() { return how.ramp > 0.55; } };
      const ok = await planeTWork(-3.92, -1.47, at, 2600, to ? 'Pins out, and the ramp down. Its springs carry most of it.' : 'Ramp up, pins in.', false, k => { how.ramp = from + (to - from) * planeEase(k); state.microPose = low.on ? 'strap_low' : 'normal'; });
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
// Chocks and strap on a main wheel; he is up on the deck, in front of it
async function planeWheelTie(n, on) {
      const how = planeHow(), s = n === 'L' ? -1 : 1, A = [1.62, 0.72], strap = 'gear_' + n;
      if (Boolean(how.chocks[n]) === on && Boolean(how.straps[strap]) === on) return true;
      await planeWalk([planeTSpot(2.75, s * A[1]), planeTSpot(A[0], s * A[1])]);
      const chock = async () => { await planeTWork(A[0], s * A[1], () => planeT(1.30, 0.70, s * 0.85), 1200, on ? 'Chocks tight against the tyre, front and back.' : 'Chocks out.', true); how.chocks[n] = on; };
      const tie = async () => {
        await planeTWork(A[0], s * A[1], () => planeT(1.60, 1.06, s * 1.10), 800, on ? 'This strap goes over the tyre.' : 'Ratchet open.', true); how.straps[strap] = 'hand';
        await planeTWork(A[0], s * A[1], () => planeT(1.42, 0.72, s * 0.85), 1700, on ? 'Over the tyre, hooked, click, click, click.' : 'Strap off and rolled up.', true); how.straps[strap] = on;
      };
      if (on) { await chock(); await tie(); } else { await tie(); await chock(); }
      planeSaved({}); await planeWalk([planeTSpot(2.75, s * A[1])]); return true;
    }
// Everything there is to do up there in one round, up on the left and down on the right. Loaded (on): propeller up, both wheels, the hook off;
// before she is let down: the hook on, both wheels, the propeller level
// The hook in his hands: a thing he holds, not one he stands in (scripts/solid-page.js)
function planeHookHeld(on) { const m = (planeTrailer().m || { userData: {} }).userData.winch_hook; if (m) m.userData.heldTool = on ? 'winch hook' : null; }
async function planeDeckRound(on) {
      const t = planeTripNow(); if (!(await planeDeckUp('L', 2.75, [planeTSpot(2.75, -0.55)]))) return false;
      // (the hook goes in his hand between the winch, (2.5, 0.5), and its cross tube, (1.95, 0.55))
      const hook = async s => {
        if ((t.hook === 'body') !== on) return;
        const T = PLANE_TRAILER, body = [[1.95, s * 0.55], () => planePoint(planeRoot(planeTripV()), ...PLANE_HAUL.hook), on ? 'Hook off. The straps have it.' : 'Hook on its front cross tube.'], home = [[2.5, s * 0.5], () => planeT(T.hook[0] - 0.06, T.hook[1], 0), on ? 'Hook home.' : 'Hook out again.'];
        const [a, b] = on ? [body, home] : [home, body], hand = s > 0 ? keloLeftHand : keloRightHand, grip = () => keloGroup.localToWorld(keloPalmLocal(hand, new THREE.Vector3())), side = s > 0 ? 'l' : 'r'; planeHookHeld(true);   // (the hand on the winch's side: in the other the rope went through him)
        await planeWalk([planeTSpot(2.75, s * 0.75), planeTSpot(...a[0])]); await planeTWork(...a[0], a[1], 700, a[2], true, null, side);
        planeHaulNow.hook = grip; t.hook = 'hand'; await planeWalk([planeTSpot(...b[0])]); await planeTWork(...b[0], b[1], 700, b[2], true, null, side); planeHaulNow.hook = null;
        t.hook = on ? null : 'body'; planeHookHeld(false); planeSaved({}); await planeWalk([planeTSpot(2.75, s * 0.75)]);
      };
      if (on) await planeProp(1); else await hook(-1);
      await planeWheelTie('L', on); await planeWheelTie('R', on);
      if (on) await hook(1); else { await planeWalk([planeTSpot(2.75, 0.55)]); await planeProp(0); }
      return planeDeckDown('R', 2.75);
    }
// The strap over the tail spring, from the ramp
async function planeTailTie(on) {
      const how = planeHow(); if (Boolean(how.straps.tail) === on) return true;
      if (!(await planeStepTo(planeTSpot(-6.0, -0.55)))) return false;
      planeHaulNow.deck = planeTrailer(); planeHaulNow.climb = null;
      await planeWalk([planeTSpot(-3.62, -0.45)]);
      await planeTWork(-3.58, -0.42, () => planeT(-2.97, 0.76, -0.28), 2000, on ? 'And one over the tail spring.' : 'Tail strap off.', true); how.straps.tail = on; planeSaved({});
      // (and round the ramp's corner: everything he does next is along that side. Straight across it he stood at the ramp's edge, in the north yard with no way on)
      await planeWalk([planeTSpot(-6.0, -0.55)]); planeHaulNow.deck = null; await planeWalk([planeTSpot(-6.1, -1.85)]); return true;
    }
// Both straps over a wing in its racks. He climbs up beside it between the rack posts (up: he is there already; stay: he does not come down)
async function planeWingTie(n, on, up = false, stay = false) {
      const how = planeHow(), s = n === 'L' ? -1 : 1;
      if ([1, 2].every(i => Boolean(how.straps[`wing_${n}${i}`]) === on)) return true;
      if (!up && !(await planeDeckUp(n, 0.1))) return false;
      for (const [i, x] of on ? [[2, -1.16], [1, 1.24]] : [[1, 1.24], [2, -1.16]]) {
        const key = `wing_${n}${i}`; if (Boolean(how.straps[key]) === on) continue;
        await planeWalk([planeTSpot(x, s * 1.02)]);
        await planeTWork(x, s * 1.02, () => planeT(PLANE_TRAILER.posts[i - 1] + (i === 1 ? -0.10 : 0.10), 1.50, s * 0.74), 1900, on ? 'Strap over the wing, down to the rack. Snug.' : 'Wing strap off.'); how.straps[key] = on; planeSaved({});
      }
      return stay || planeDeckDown(n, 0.1);
    }
// The propeller stood up (1) or level again (0): beside the wings there is no room for it across. Its blades lie along its own y (level at a quarter
// turn: js/buildmodels.js). He takes the blade that points up, or the one on his side when it is level, and stands on that side. Level all the way up
// the ramp: upright its tip is 14 cm over the wheels' ground, lower than the ramp in front of them; and 15 degrees off upright, to his side, clear of the winch's rope
async function planeProp(to) {
      const t = planeTripNow(), root = planeRoot(planeTripV()), prop = root.userData.prop; if ((t.prop || 0) === to) return true;
      const a0 = t.propA ?? (t.prop ? PLANE_HAUL.lean : prop.rotation.x), c = Math.cos(a0), n = Math.sin(a0), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), mine = root.worldToLocal(new THREE.Vector3(state.botPos.x, 0, state.botPos.z)).z > 0 ? 1 : -1, s = Math.abs(c) > 0.05 ? Math.sign(c) : mine * Math.sign(n) || 1;   // (s: which of the two blades)
      const side = to && Math.abs(n) > 0.05 ? Math.sign(s * n) : mine, d = wrap((to ? (s > 0 ? 0 : Math.PI) + side * PLANE_HAUL.lean : s * side * Math.PI / 2) - a0), grip = () => { prop.updateWorldMatrix(true, false); return prop.localToWorld(new THREE.Vector3(0, s * 0.42, 0)); };
      const climb = planeBodyHall() === 'trailer' && !planeHaulNow.deck; if (climb && !(await planeDeckUp('L', 2.75, [planeTSpot(2.75, -0.5)]))) return false;
      t.propA = a0; planeCrane.hand = side > 0 ? 'l' : 'r';
      if (planeHaulNow.deck) await planeWalk([planeSpot(root, 2.18, side * 0.30)]);   // (up on the deck straight there, over the rope: a flight leaves it at any angle, and to a blade on the far side the way finder knows no way up here)
      const ok = await planeWorkAt(planeSpot(root, 2.18, side * 0.30), grip, 1500, to ? 'Propeller upright.' : 'Propeller level again.', false, k => { t.propA = prop.rotation.x = a0 + d * planeEase(k); });
      planeHaulGaps.push(['prop', planeCrane.gap && +planeCrane.gap.toFixed(3)]); if (ok) { t.prop = to; if (!to) delete t.propA; } planeSaved({}); if (climb) await planeDeckDown('L', 2.75, [planeTSpot(2.75, -0.5)]); return ok;
    }
// The winch's hook from the headboard to the airplane, on foot over the deck and down the ramp, or home again
// To p on the other side of the trailer and the pickup before it: round the pickup's nose, not over the tongue between them
async function planeRoundRig(p) {
      const T = planeTrailer(), h = tripStateNow().hitch; if (!T || !T.m || !h || h.trailer !== T.v.id) return;
      const at = q => T.m.worldToLocal(new THREE.Vector3(q.x, T.m.position.y, q.z)).divideScalar(1.6), a = at(state.botPos), b = at(p);
      if (a.z * b.z < 0 && a.x > 3 && a.x < 11.8) for (const z of [Math.sign(a.z) * 1.7, Math.sign(b.z) * 1.7]) await planeStepTo(planeTSpot(12.1, z));
    }
// Straight back from the tail he pushed at, clear of it on every side, before he goes anywhere (between its two halves he found no way out, in the north)
function planeFromTail(v) {
      const p = state.botPos, d = Math.hypot(p.x - v.x, p.z - v.z) || 1; return planeStepTo({ x: p.x + (p.x - v.x) / d * 0.95, z: p.z + (p.z - v.z) / d * 0.95 });
    }
async function planeHook(on) {
      const t = planeTripNow(), root = planeRoot(planeTripV()); if ((t.hook === 'body') === on) return true;
      const T = PLANE_TRAILER, grip = () => keloGroup.localToWorld(keloPalmLocal(keloRightHand, new THREE.Vector3())), S = t.body === 'trailer' ? t.bodyX : PLANE_HAUL.start, by = [S + 1.28, -0.65], foot = planeTSpot(-6.2, -0.75), head = planeTSpot(2.47, -0.42), wide = planeTSpot(-4.3, -1.0);   // (wide: past its engine)
      planeHaulNow.climb = null; planeHookHeld(true);
      const atBody = () => planePoint(root, ...PLANE_HAUL.hook), atHome = () => planeT(T.hook[0] - 0.06, T.hook[1], 0);
      if (S < -4) {
        if (!(await planeStepTo(on ? planeTSpot(-6.2, -1.3) : planeTSpot(-6.2, -1.3)))) return false;
        planeHaulNow.deck = planeTrailer();
        if (on) { await planeWalk([planeTSpot(-5.3, -1.0), wide, planeTSpot(-3.0, -0.55), head]); await planeTWork(2.47, -0.42, atHome, 700, 'Winch in free spool, hook in hand.', true); }
        else { await planeWalk([planeTSpot(-4.8, -1.15), planeTSpot(...by)]); await planeTWork(...by, atBody, 900, 'Hook off.', true); }
        planeHaulNow.hook = grip; t.hook = 'hand';
        await planeWalk(on ? [planeTSpot(-3.0, -0.72), wide, planeTSpot(...by)] : [wide, planeTSpot(-3.0, -0.60), head]);
        planeHaulNow.hook = null; t.hook = on ? 'body' : null;
        await planeTWork(...(on ? by : [2.47, -0.42]), on ? atBody : atHome, 900, on ? 'Hook on its front cross tube.' : 'Rope wound in, hook home.', true);
        planeSaved({}); await planeWalk(on ? [planeTSpot(-4.8, -1.15), planeTSpot(-6.2, -1.3)] : [planeTSpot(-3.0, -0.55), wide, planeTSpot(-5.3, -1.0), planeTSpot(-6.2, -1.3)]);
        planeHookHeld(false); planeHaulNow.deck = null; return true;
      }
      return planeDeckRound(!on);   // (up on the deck)
    }
// The winch pulls the body up the ramp onto the deck (up), or lets it down
async function planeWinch(up) {
      const t = planeTripNow(), v = planeTripV(), T = planeTrailer(), a = t.body === 'trailer' ? t.bodyX : PLANE_HAUL.start, b = up ? PLANE_HAUL.on : PLANE_HAUL.start;
      // (on the side he is on, or on the other when the pickup leaves no room there)
      let s = T.m.worldToLocal(new THREE.Vector3(state.botPos.x, T.m.position.y, state.botPos.z)).z > 0 ? 1 : -1; if (!(await planeStepTo(planeTSpot(3.82, s * 0.85)))) { s = -s; if (!(await planeStepTo(planeTSpot(3.82, s * 0.85)))) return false; }
      tripStateNow().loads[T.v.id] = v.id; t.body = 'trailer'; t.bodyX = a;
      const L = Math.abs(b - a);
      const ok = await planeTWork(3.82, s * 0.85, () => planeT(3.50, 1.08, s * 0.62), L / PLANE_HAUL.winch * 1000, up ? 'Winch in, slowly. Up the ramp she comes.' : 'Winch out, slowly. Down she rolls.', false, k => { t.bodyX = a + (b - a) * planeEase(k); });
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
      const off = (x, z, r) => Math.abs(x - X) > 9 + r || (z - z1) * o > 6 + r;
      // (nor where the rig goes next in the north yard, the gap in the row of machines and the ground behind it, planeRoad: the grader stood in the gap. There only when there is no other place)
      const way = (x, z, r) => H === 'north' && x > 10 - r && x < 72 + r && z < -148 + r;
      // (from the road he still sits in the pickup: out of it first, he cannot drive the other one off from there, and the tow ended here, the grader on the lane)
      if (state.riding && inWay().length) await planeOut();
      return (await smMakeWay(inWay, (x, z, r) => off(x, z, r) && !way(x, z, r), 'my airplane')) || smMakeWay(inWay, off, 'my airplane');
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
async function planeYardGo(H, to, say) {
      const T = planeTrailer(), tow = planeTow(); let W = planeYardWay(H), s0 = planeYardS(H);
      if (s0 === null) { if (!(W = to === 'park' ? null : planeYardJoin(H))) return false; s0 = 0; }
      const s1 = W[to];
      if (Math.abs(s1 - s0) < 0.15) return true;
      if (!(await planeHitched()) || !(await tripBoard(tow, 'Moving the airplane trailer'))) return false;
      planeSay(s1 > s0 ? 'Backing the airplane trailer up' : 'Pulling the airplane trailer out', say);
      tripSetRiding(tow, 0.4);
      const V = s1 > s0 ? PLANE_HAUL.speed : PLANE_HAUL.ahead, len = Math.abs(s1 - s0), ms = (len / V + 1.2) * 1000, dir = Math.sign(s1 - s0);
      // (eased in and out over 1.2 s; from where it really stands onto its line within the first two units)
      const go = m => { const q = m / 1000, e = 1.2, full = len / V + e; if (q >= full) return len; return q < e ? V * q * q / (2 * e) : q > full - e ? len - V * (full - q) ** 2 / (2 * e) : V * (q - e / 2); };
      const w0 = planeYardAt(H, s0, W), off = { x: T.v.x - w0.x, z: T.v.z - w0.z, b: Math.atan2(Math.sin((T.v.rotY || 0) - w0.b), Math.cos((T.v.rotY || 0) - w0.b)), h: Math.atan2(Math.sin(state.botRotY - w0.th), Math.cos(state.botRotY - w0.th)) };
      const L = PLANE_TRAILER.tongue * 1.6, hx = tripHitchX(tow);
      const pose = m => {
        const g = go(m), w = planeYardAt(H, s0 + dir * g, W), k = Math.max(0, 1 - g / Math.min(3, len)), e = k * k * (3 - 2 * k), x = w.x + off.x * e, z = w.z + off.z * e, b = w.b + off.b * e, th = w.th + off.h * e;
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
// (load: to the way that stops on the lane, where the body goes up the ramp. At the Workshop that one begins out on the shore: from the road in front
// of the hangar the trailer is still in its turn there)
async function planeRoad(H, load = false) {
      const tow = planeTow(), Y = PLANE_YARD[H], L = PLANE_TRAILER.tongue * 1.6, hx = tripHitchX(tow); if (!(await planeHitched())) return false;
      if (state.riding === tow.id) tripSetRiding(tow, 0.8);   // (still in the seat from the yard, he went on at the yard's crawl)
      planeSay('Towing his airplane', H === 'north' ? 'Over the pass to the north yard, wide in the bends. Under the bridge there is room: the wings are off.' : 'Home over the pass, wide in the bends.');
      // (leg by leg, so that each bend is one planned curve for the long trailer: on the road's own middle it cut the corner by the plant)
      // (in the north yard through the gap Pass Road comes down to in the row of machines, js/machinepark.js, and round behind the row: round its west end there is no
      // room to turn along behind it, and the grader's tail stands in that line; he stood there for good, BUG-780.
      // Home the same way: round behind the row and out through the gap, straight on up Pass Road)
      const up = H === 'north', runs = (list, x, z, h) => list.flatMap((run, j) => [0, 1, -1].map(d => ({ x: x + d, z, h, run, cost: j * 3 + Math.abs(d) }))), here = () => ({ x: state.riding === tow.id ? state.botPos.x : tow.x, z: state.riding === tow.id ? state.botPos.z : tow.z });
      const legs = up ? [[66, -14, Math.PI, [26, 20, 14]], [68, -136, Math.PI, [12, 8]], [66.4, -163, Math.PI, [10, 6]], [48, -176, -Math.PI / 2, [8, 5, 3]]] : [[48, -192, Math.PI / 2, [6, 3]], [66.4, -164, 0, [10, 6, 3]], [68, -134, 0, [14, 10]], [62.2, -84, 0, [12, 8, 5]], [66, -20, 0, [12, 8]]];
      for (const [lx, lz, lh, run] of legs) { const past = up ? here().z < lz + 14 && (lh === Math.PI || here().x < lx + 4) : lz < -150 ? here().z > -152 || here().x > lx + 4 : here().z > lz - 14; if (!past && !(await rigTow(tow, runs(run, lx, lz, lh), 'Towing his airplane over the pass', PLANE_HAUL.road))) return false; }
// (the end: crosswise in front of the lane with the trailer nearly straight behind, in the north a little further out too, planeYardJoin backs in from there; at the Workshop on Workshop Road, looking east, from a round over the shore)
      const ends = up ? [0, 2, 4, 6].flatMap((d, i) => [8, 6, 4, 2, 0].flatMap((e, k) => [25, 21, 17, 13].map((run, j) => ({ x: 36.4 - L + hx - d, z: -168 - e, h: -Math.PI / 2, run, cost: i * 2 + k + j * 3 }))))
        : (load ? [56, 58.5, 61] : [58, 61, 55]).flatMap((x, i) => (load ? [PLANE_YARD.ws.park[1], 21.9, 20.9] : [7.6, 8.6, 6.6]).flatMap((z, k) => [18, 14, 11].map((run, j) => ({ x, z, h: Math.PI / 2, run, cost: i * 2 + k + j * 3 }))));
      return rigTow(tow, ends, 'Towing his airplane over the pass', PLANE_HAUL.road);
    }

// --- A wing from its stand into the trailer's racks, or back, by the crane of the hangar it is in
function planeWingShift(rig, H, n, toTrailer) {
      const m = planeTrailer().m; m.updateMatrixWorld(true);
      const P = planeWingOnTrailer(n), S = { p: planeWingMiddle(n, planeWingOnStand(H, n)), k1: 1, k2: 1, up: PLANE_RISE.stand }, Q = { p: planeWingMiddle(n, { p: m.localToWorld(P.p.clone().multiplyScalar(1.6)), q: m.getWorldQuaternion(new THREE.Quaternion()).multiply(P.q) }), k1: 1, k2: 1, up: PLANE_RISE.trailer };
      const b = planeStandAt(H, n).b; return toTrailer ? planeWingTrack(rig, S, Q, b) : planeWingTrack(rig, Q, S, b);
    }
async function planeWingRack(H, n, toTrailer, next = null) {   // (next: the wing after it)
      const t = planeTripNow(), root = planeRoot(planeTripV()), wing = root.userData.wings[n], s = n === 'L' ? -1 : 1, from = toTrailer ? 'stand:' + H : 'trailer'; if (t.wings[n] !== from) return true;
      const rig = await planeTakeCrane(H); if (!rig) return false;
      const way = planeWingShift(rig, H, n, toTrailer), side = n === 'L' ? 'left' : 'right', onDeck = [planeTSpot(0.1, s * 1.02), () => planeT(0.1, 1.55, s * 0.76)], onStand = planeSlingSpot(H, n, false);
      planeSay(toTrailer ? `Lifting the ${side} wing onto the trailer` : `Lifting the ${side} wing off the trailer`, `The hook is on its way over the ${side} wing.`, '🏗️');
      if (!planeCraneReaches(rig, way)) { state.speechBubble = 'The crane does not reach that far. The trailer has to stand better.'; return false; }
      const hook = planeHookOver(rig, n);
      if (toTrailer) { if (!(await planeRacks(n, 1)) || !(await planeStepTo(onStand[0])) || !(await hook)) return false; await planeSling(n, true, ...onStand); }
      else {
        if (!(await planeDeckUp(n, 0.1)) || !(await planeWingTie(n, false, true, true))) return false;
        await planeWalk([onDeck[0]]); if (!(await hook)) { await planeDeckDown(n, 0.1); return false; } await planeSling(n, true, ...onDeck); await planeDeckDown(n, 0.1);
      }
      planeCrane.wing = n; let done = false;
      try {
        state.speechBubble = toTrailer ? 'Up, over, and down into its rack. Gently.' : 'Up, over, and down onto its stand.'; renderAllUI();
        done = await planeWingCarry(rig, wing, n, way, planeTSpot(-4.6, s * 2.9), toTrailer ? planeTSpot(0.1, s * 1.95) : onStand[0], toTrailer && next ? () => planeRacks(next, 1) : null);
      } finally {
        if (done) t.wings[n] = toTrailer ? 'trailer' : 'stand:' + H;
        wing.userData.hung = null; planeCrane.wing = null; if (!done) planeCrane.sling = null; planeTripDress(); const T = planeTrailer(); delete vsShapes[T.v.id]; savePersistentBrainState();
      }
      if (!done) return false;
      const on = () => (next ? planeHookSend(rig, next) : planeCraneSend(() => planeCraneGo(rig, { d: rig.park.d })));
      if (toTrailer) { if (!(await planeDeckUp(n, 0.1))) return false; await planeSling(n, false, ...onDeck); on(); return planeWingTie(n, true, true); }
      await planeSling(n, false, ...onStand); on(); return planeRacks(n, 0);
    }

// With its wings on it rolls over the empty stands beside it: they are 1.36 m high and begin 3.04 m out; out there nothing of it is lower than the
// wing's underside, 1.54 m (the struts' heads are 2.9 m out). The last check has one box for wing and struts together, and heights only in bands: the
// part outside 2.95 m is asked for in the band above the stands, the rest as it is
const PLANE_INNER = 2.95 * 1.6;
function planeOverStands(body) {
      const S = Object.values(planeCrane.stands), up = WORKSHOP_PAD_Y + 0.12 + 3.05;
      return body.flatMap(b => {
        if (b.hw <= PLANE_INNER || !S.some(g => Math.hypot(g.position.x - b.x, g.position.z - b.z) < 14)) return [b];
        const w = (b.hw - PLANE_INNER) / 2, c = PLANE_INNER + w;
        return [{ ...b, hw: PLANE_INNER }, ...[-1, 1].map(s => ({ ...b, x: b.x - b.uz * s * c, z: b.z + b.ux * s * c, hw: w, y0: up, y1: Math.max(b.y1, up + 0.15) }))];
      });
    }
if (typeof smAround === 'function') {
  const smAroundBeforePlane = smAround;
  smAround = function (v, skip) {
      const W = smAroundBeforePlane(v, skip), mine = planeTripV(); if (mine && v && v.id === mine.id && Object.keys(planeCrane.stands).length) W.drawn = body => vsInDrawn(planeOverStands(body));
      return W;
    };
}

// --- Where it is and what comes next
function planeSite(H) {
      const n = H === 'north' ? 3 : 1, bay = workshopAssemblyBay(n), fp = buildFootprint('ultralight'), o = PLANE_HALLS[H].out, over = Math.max(0, fp.length - (bay.d || fp.length)) / 2;
      return { x: bay.x, z: bay.z + o * -1 * fp.centerX + o * over, rotY: -o * Math.PI / 2, floorY: Number.isFinite(bay.y) ? bay.y : null, bay: n, bayKey: bay.key, door: bay.door || null, outside: bay.outside || null, name: n === 1 ? 'build bay 1 in his hangar' : 'build bay 3 in his big hangar', inWorkshop: true };
    }
function planeBodyHall() { const t = planeTripNow(), v = planeTripV(); if (t.body === 'trailer') return 'trailer'; return v && v.z < -80 ? 'north' : 'ws'; }
function planeHaulStep(to) {
      const t = planeTripNow(), at = planeBodyHall(), W = ['L', 'R'], how = planeHow(), w = n => t.wings[n], H = planeTrailerHall(), way = planeYardWay(H), s = planeYardS(H), v = planeTripV(), J = s === null ? planeYardJoin(H) : null, near = s !== null || Boolean(J), nearLine = s !== null || Boolean(J && J.line >= J.turned);
      const on = p => s !== null && Math.abs(s - way[p]) < 0.6, step = (key, run) => ({ key, run }), go = (p, say) => step('yard-' + p, async () => (await planeLaneFree(H)) && (await planeYardGo(H, p, say)) && planeOut());   // (what stands on the lane now: out of the hangar the grader stood in it)
      const crane = async f => { const ok = await f(); await planeReturnCrane(); return ok; };
      if (at === to) {
        const off = W.filter(n => w(n) !== 'on');
        if (tripStateNow().hitch && tripStateNow().hitch.trailer === planeTrailer().v.id && H === to && !on('park')) return step('park', async () => (await planeYardGo(H, 'park', 'Trailer out of the way, back to its place.')) && planeOut());
        if (planeHow().jack === 0 && on('park')) return step('unhitch', async () => { await planeOut(); await planeRoundRig(planeTSpot(4.5, 0.84)); await planeTWork(4.5, 0.84, () => planeT(4.50, 0.90, 0.42), 1600, 'Jockey wheel down, coupler off the ball.', false, k => { how.jack = k; }); how.jack = 1; tripUnhitch(); planeSaved({}); return true; });
        if (Math.hypot(v.x - planeSite(to).x, v.z - planeSite(to).z) > 0.4) return step('push-in', async () => { const S = planeSite(to); return (await pushPlane(v, { x: S.x, z: S.z }, 'Pushing his airplane back into the hangar', [planeTrailer().v.id])) !== false; });
        if (off.length) return step('wing-on-' + off[0], () => crane(async () => { for (const [i, n] of off.entries()) if (!(await planeWingFit(to, n, off[i + 1]))) return false; return true; }));
        if (t.prop) return step('prop-level', () => planeProp(0));
        return null;
      }
      if (at !== 'trailer') {
        const off = W.filter(n => w(n) === 'on');
        if (off.length) return step('wing-off-' + off[0], () => crane(async () => { for (const [i, n] of off.entries()) if (!(await planeWingOff(at, n, off[i + 1]))) return false; return true; }));
        if (H !== at) return step('fetch-trailer', () => planeRoad(at, true));
        if (!nearLine) return step('trailer-to-yard', () => planeRoad(at, true));
        if (!on('line')) return step('yard-line', async () => (await planeLaneFree(at)) && (await planeYardGo(H, 'line', 'Back... back... round onto the hangar\'s lane.')) && planeOut());
        if (!how.ramp) return step('ramp-down', () => planeRamp(1));
        const p = planeTSpot(PLANE_HAUL.start, 0);
        if (Math.hypot(v.x - p.x, v.z - p.z) > 0.12) return step('push-out', async () => (await pushPlane(v, p, 'Pushing his airplane out of the hangar', [planeTrailer().v.id])) !== false && planeFromTail(v));
        if (t.hook !== 'body') return step('hook-on', () => planeHook(true));
        return step('winch-up', () => planeWinch(true));
      }
      const there = H === to, trail = W.filter(n => w(n) === 'trailer'), stands = W.filter(n => /^stand/.test(w(n)));
      const tied = n => how.straps['gear_' + n] && how.chocks[n];
      if (!there || trail.length) {
        if (t.bodyX < PLANE_HAUL.on - 0.01) return step('winch-up', () => planeWinch(true));
        if (!how.straps.tail && how.ramp) return step('tail-on', () => planeTailTie(true));
        if (how.ramp) return step('ramp-up', () => planeRamp(0));
        if (!(tied('L') && tied('R')) || t.hook === 'body' || t.prop !== 1) return step('deck-tie', () => planeDeckRound(true));
      }
      if (!there) {
        if (stands.length) {
          if (!on('bay')) return go('bay', 'Straight back under the crane, easy.');
          return step('wing-load-' + stands[0], () => crane(async () => { for (const [i, n] of stands.entries()) if (!(await planeWingRack(H, n, true, stands[i + 1]))) return false; return true; }));
        }
        for (const n of W) if (!how.straps[`wing_${n}1`] || !how.straps[`wing_${n}2`]) return step('wing-tie-' + n, () => planeWingTie(n, true));
        if (s !== null && !on('park')) return step('pull-out', () => planeYardGo(H, 'park', 'Out of the hangar and round, nice and wide.'));
        return step('road', () => planeRoad(to));
      }
      if (trail.length) {
        if (!near) return step('road', () => planeRoad(to));
        if (!on('bay')) return step('back-in', async () => (await planeLaneFree(to)) && (await planeYardGo(H, 'bay', 'Round, and back into the hangar, under the crane.')) && planeOut());
        return step('wing-unload-' + trail[0], () => crane(async () => { for (const [i, n] of trail.entries()) if (!(await planeWingRack(H, n, false, trail[i + 1]))) return false; return true; }));
      }
      for (const n of W) if (how.racks[n + 1] || how.racks[n + 2]) return step('racks-' + n, () => planeRacks(n, 0));
      if (!on('line')) return go('line', 'Out of the hangar again, to let her down.');
      if (!how.ramp) return step('ramp-down', () => planeRamp(1));
      if (how.straps.tail) return step('tail-off', () => planeTailTie(false));
      if (t.prop || t.hook !== 'body' || W.some(n => how.straps['gear_' + n] || how.chocks[n])) return step('deck-free', () => planeDeckRound(false));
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
        state.currentLocKey = 'custom'; state.customPlaceName = PLANE_HALL_NAMES[planeTrailerHall()];   // (not at his computer or on his sofa any more, where he was last: his body took those poses instead of bending down)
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
      planeGear.asked = true; for (const m of need) if (!state.requestsToUser.some(r => !r.fulfilled && !r.declined && r.requestedGear === m.item) && !state.mailbox.some(q => q.name === m.item)) planeGear.asked = Boolean(addItemRequest(m.item, m.category, m.why, 'Planning a flight')) && planeGear.asked;
      return !need.length;
    }
// Under way on its trailer, or with a wing off?
function planeApart() { const t = state.planeTrip; return Boolean(t && ((t.wings && ['L', 'R'].some(n => t.wings[n] !== 'on')) || t.body === 'trailer' || t.to)); }
// Is v the airplane, its trailer or the pickup, in the middle of the trip? (a save loaded then leaves them on the lane or the road where they stand)
function planeOnItsWay(v) { if (!planeApart()) return false; const T = trailerFor('airplane'), w = planeTow(); return Boolean((T && v.id === T.id) || (w && v.id === w.id) || (planeTripV() && v.id === planeTripV().id)); }
// Before a flight: over to the field when he has the trailer (without it he flies from the Workshop's apron as before)
async function planeToField() {
      const t = planeTripNow(); if (planeBodyHall() === 'north' && !planeApart()) return true;
      const gear = planeGear(); if (!gear) { if (!planeApart()) return true; planeSay('Waiting for the trailer', 'My airplane is in pieces and I need its trailer and the pickup to go on.'); return 'not-ready'; }
      if (planeApart() && t.to && t.to !== 'north' && !(await planeHaul(t.to))) return false;
      if (planeBodyHall() === 'north' && !planeApart()) return true;
      if (!planeApart() && !planeBayFree('north')) {
        // (the trailer parked in front of the hangar stands on the strip along the shore, js/planefield.js)
        if (planeTrailerHall() === 'ws' && Math.hypot(planeTrailer().v.x - PLANE_YARD.ws.park[0], planeTrailer().v.z - PLANE_YARD.ws.park[1]) < 12) { planeSay('No strip free today', 'Bay 3 in the big hangar is taken, and here the trailer stands on my strip along the shore. I fly when the bay is free again.'); return 'no-strip'; }
        planeSay('No room in the big hangar', 'Bay 3 in the big hangar is taken, so today I fly from here.'); return true;
      }
      return planeHaul('north');
    }
// After a flight from the field: it stays there, or comes home. He says why
function planeParkChoice() {
      const ask = planeTripNow().ask; if (ask) return { to: ask, why: ask === 'ws' ? 'I was asked to keep it at the Workshop.' : 'I was asked to keep it in the north yard.' };
      const v = planeTripV();
      if (!planeBayFree('north')) return { to: 'ws', why: 'I need bay 3 in the big hangar for a build, so it goes home.' };
      if (!planeBayFree('ws')) return { to: 'north', why: 'Bay 1 at the Workshop is taken by a build, and here it is steps from the field.' };
      if (v && (v.wear || 0) >= 60) return { to: 'ws', why: 'It is due for a proper look-over, and my tools and the machines are at the Workshop.' };
      return { to: 'north', why: 'It stays here: the field is right outside the door, and next time I only push it out.' };
    }
async function planeParkAfterFlight() {
      if (planeBodyHall() !== 'north' || planeApart()) return true;
      const c = planeParkChoice(), t = planeTripNow(); t.why = c.why; delete t.ask; planeSay('Putting his airplane away', c.why, '✈️'); await sleepPace(2500);
      return c.to === 'ws' && planeGear() ? planeHaul('ws') : true;
    }
// "Park your airplane in the north yard", "bring the plane back to the Workshop"
function planeParkAsk(m) {
      if (!/\b(air ?plane|plane|ultra-?light|aircraft)\b/i.test(m) || !/\b(park|keep|store|bring|take|tow|haul|move|put)\b/i.test(m) || !builtAirplane()) return null;
      return /\b(north|big hangar|runway|field)\b/i.test(m) ? 'north' : /\b(workshop|home|back)\b/i.test(m) ? 'ws' : null;
    }
function planeParkAnswer(to, visitor) {
      const at = planeBodyHall(); planeSaved({ ask: to });   // (kept for after his next flight, which goes from the north yard)
      if (at === to && !planeApart()) return sayToVisitor(`It's already there, ${visitor}: my airplane stands in ${PLANE_HALL_NAMES[to]}.`, visitor);
      if (!planeGear()) return sayToVisitor(`I'd like to, ${visitor}, but its wings have to come off for the bridge, and I still need its trailer and a pickup. ${planeGear.asked ? 'I\'ve asked for them at the Post Office.' : 'I\'ll ask for them once my other requests are answered.'}`, visitor);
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
