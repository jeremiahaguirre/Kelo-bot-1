// Kelo-bot-1 — js/pushtools.js
// Loaded after chores.js. The wheeled tools of the road jobs (BUG-103, BUG-110): the wheelbarrow, the plate compactor,
// the walk-behind road roller, the line striper and the emulsion sprayer cart. They weigh 26 to about 700 kg, so they are never in his arms: each stands on the ground
// where he left it, he takes it by its two grips, pushes it there on its own wheels (or drums) and lets it go again.
//
// Real-size Blender models (tools/blender/buildings/push_tools.py; CC0), their origin on the ground under the grips,
// pointing along +z. A tool stands on its wheel and one other point (the barrow's legs, the compactor's plate). In his
// hands it turns about the axle: the barrow's legs come off the ground, the compactor tips back onto its transport
// wheels, and to empty the barrow he lifts its handles until the tray pours.
//
// Not in use they stand between the Storehouse and the Workshop, far enough apart that he can swing each one round
// (PUSH_HOME). A new one waits on the Post Office's promenade until he wheels it home.
//
// state.pushTools: { barrow: { at: 'home' | 'post' | 'yard', x, z, ry } }   (x, z: under the grips)

const PUSH_U = 1.6;
// grip, axle: metres. other: the second point it stands on (z). carry: how high the grips are held; tilt: how far it is
// tipped back instead (radians, minus = its front up). spin: the parts that roll, with their radius.
const PUSH_TOOLS = {
  barrow: { re: /\bwheel ?barrow\b/i, file: 'push-barrow.glb', grip: [0.297, 0.596], axle: [0.203, 1.227], other: 0.44, carry: 0.72,
    spin: { wheel: 0.203 }, hold: 0.42, pace: 0.6, turn: 2.0, long: 1.43, wide: 0.65, round: 1.3 },
  compactor: { re: /\bplate compactor\b|\bcompactor\b|\btamper\b/i, file: 'push-compactor.glb', grip: [0.155, 0.93], axle: [0.09, 0.44], other: 0.98, tilt: -0.2,
    spin: { wheel: 0.09 }, hold: 0.44, pace: 0.5, turn: 1.6, long: 1.07, wide: 0.5, round: 1.1, work: 0.25, shake: 0.004 },
  roller: { re: /\b(road|walk.?behind|pedestrian) roller\b/i, file: 'push-roller.glb', grip: [0.20, 0.93], axle: [0.20, 1.45], other: 1.975,
    spin: { drum_rear: 0.20, drum_front: 0.20 }, hold: 0.44, pace: 0.36, turn: 0.9, long: 2.175, wide: 0.762, round: 1.8, work: 0.25, shake: 0.0015 },
  striper: { re: /line striper|striping machine|line marking machine/i, file: 'push-striper.glb', grip: [0.22, 0.95], axle: [0.20, 0.72], other: 1.55,
    spin: { wheel: 0.20, wheel_front: 0.125 }, hold: 0.44, pace: 0.5, turn: 1.6, long: 1.675, wide: 0.66, round: 1.4, work: 0.3, shake: 0.001 },
  sprayer: { re: /asphalt distributor|emulsion sprayer|tack (coat )?sprayer/i, file: 'push-sprayer.glb', grip: [0.22, 0.95], axle: [0.20, 0.78], other: 1.36,
    spin: { wheel: 0.20, wheel_front: 0.125 }, hold: 0.44, pace: 0.4, turn: 1.2, long: 1.54, wide: 0.79, round: 1.5, work: 0.3, shake: 0.001 },
  // (tipped back onto its two wheels to go, stood up again where it stays; `long` is its reach tipped back)
  bin: { re: /\bwheelie ?bin\b|\brecycling bin\b|\bgarbage cart\b/i, file: 'push-bin.glb', grip: [0.18, 0.965], axle: [0.10, 0.085], other: 0.61, tilt: -0.45, lean: true,
    spin: { wheel: 0.10 }, hold: 0.42, pace: 0.6, turn: 2.0, long: 1.08, wide: 0.58, round: 1.2 },
  // his own: what weighs over 25 kg and has no wheels goes on it (js/heavygoods.js)
  handtruck: { re: /\bhand ?truck\b|\bsack (truck|barrow)\b/i, file: 'push-handtruck.glb', grip: [0.18, 1.185], axle: [0.127, 0.10], other: 0.40, tilt: -0.6, lean: true, his: 'A hand truck',
    spin: { wheel: 0.127 }, hold: 0.42, pace: 0.55, turn: 1.8, long: 1.02, wide: 0.51, round: 1.2 },
  // his own: a gas cylinder stands on it, chained (js/heavygoods.js)
  cylindercart: { re: /\b(gas )?cylinder (cart|trolley|truck)\b/i, file: 'push-cylindercart.glb', grip: [0.18, 1.185], axle: [0.127, 0.10], other: 0.38, tilt: -0.6, lean: true, his: 'A gas cylinder cart',
    spin: { wheel: 0.127 }, hold: 0.42, pace: 0.55, turn: 1.8, long: 1.02, wide: 0.51, round: 1.2 },
  // his own too, with 2 m forks: whatever stands on a pallet (js/heavygoods.js)
  pallettruck: { re: /\bpallet (truck|jack)\b/i, file: 'push-pallettruck.glb', grip: [0.16, 0.98], axle: [0.10, 0.42], other: 2.36, his: 'A long-fork pallet truck',
    spin: { wheel: 0.10, wheel_front: 0.041 }, hold: 0.44, pace: 0.55, turn: 1.6, long: 2.58, wide: 0.54, round: 1.8 }
};
const PUSH_NOT = /\b(toy|parts|kit|tyre|tire|spare|hand tamper|trash|waste|garbage|soil|single.?drum|tandem|cover)\b/i;
const PUSH_NOT_BIN = /\b(toy|parts|kit|spare|cover|liners?|bags?|model)\b/i;
const PUSH_HOME = { barrow: { x: 17.0, z: -19.4, ry: -Math.PI / 2 }, compactor: { x: 16.5, z: -16.1, ry: -Math.PI / 2 }, roller: { x: 16.6, z: -8.2, ry: Math.PI },
  striper: { x: 16.6, z: -22.4, ry: -Math.PI / 2 }, sprayer: { x: 16.6, z: -25.2, ry: -Math.PI / 2 },
  bin: { x: 11.0, z: -25.0, ry: 0 }, handtruck: { x: 12.6, z: -25.0, ry: 0 }, cylindercart: { x: 22.6, z: -20.8, ry: 0 },
  pallettruck: { x: -3.4, z: -42.5, ry: Math.PI } };   // (beside the lane behind the Storehouse, with js/heavygoods.js HEAVY_HOME)
// (side by side on the pavement east of the Post Office, the lake at z 8.6 and x 29; the barrow on the promenade)
const PUSH_POST = { barrow: { x: 21.4, z: 7.5, ry: Math.PI / 2 }, striper: { x: 24.4, z: 4.6, ry: 0 }, compactor: { x: 25.55, z: 4.9, ry: 0 }, roller: { x: 26.85, z: 4.0, ry: 0 }, sprayer: { x: 28.25, z: 4.4, ry: 0 },
  bin: { x: 22.9, z: 4.6, ry: 0 }, handtruck: { x: 18.4, z: 3.4, ry: 0 }, cylindercart: { x: 22.6, z: -20.8, ry: 0 }, pallettruck: { x: -3.4, z: -42.5, ry: Math.PI } };   // (the pallet truck is his from the start and never waits there)
const PUSH_TIP = 0.75;                      // the barrow emptied: its handles up at 43 degrees
const PUSH_HEAP = { gravel: 0x8d8a84, asphalt: 0x232326, soil: 0x5a4330 };

const pushTools = {};                       // key -> { group, tilt, parts, obstacles, held, ... }
let pushHeld = null;                        // the one in his hands
const pushHands = { l: new THREE.Vector3(), r: new THREE.Vector3() }, pushV = new THREE.Vector3();

function pushToolKey(name) {
      const n = String(name || '');
      if (PUSH_TOOLS.bin.re.test(n)) return PUSH_NOT_BIN.test(n) ? null : 'bin';
      if (!n || PUSH_NOT.test(n) || (typeof vehicleTypeFor === 'function' && vehicleTypeFor(n))) return null;
      return Object.keys(PUSH_TOOLS).find(k => PUSH_TOOLS[k].re.test(n)) || null;
    }
function pushToolOwned(key) { return ownedItemNames().find(n => pushToolKey(n) === key) || PUSH_TOOLS[key].his || null; }
// Stands outside, not on a Storehouse shelf (js/storehouse.js asks)
function keptOnItsWheels(name) { return Boolean(pushToolKey(name) || (typeof heavyKey === 'function' && heavyKey(name))); }
function pushState() {
      if (!state.pushTools || typeof state.pushTools !== 'object' || Array.isArray(state.pushTools)) state.pushTools = {};
      return state.pushTools;
    }
function pushGround(x, z) { return typeof keloFloorAt === 'function' ? keloFloorAt(x, z) : getIslandGroundHeight(x, z); }

// Where the grips are, tipped by th about the axle: [height over the axle's ground, distance ahead of the axle], units
function pushGripAt(T, th) {
      const y = T.grip[1] - T.axle[0], z = -T.axle[1], c = Math.cos(th), s = Math.sin(th);
      return [(T.axle[0] + y * c - z * s) * PUSH_U, (y * s + z * c) * PUSH_U];
    }
// How far it is tipped standing on its own on the ground there (its axle over ax, az)
function pushRestTilt(M, ax, az, ry) {
      const T = M.tool, d = (T.axle[1] - T.other) * PUSH_U;     // (minus: the other point is ahead of the axle)
      return Math.atan((pushGround(ax - Math.sin(ry) * d, az - Math.cos(ry) * d) - pushGround(ax, az)) / d);
    }
// How far it is tipped in his hands: the barrow so that its grips are at his hands' height, whatever the slope
function pushCarryTilt(M, ax, az, ry) {
      const T = M.tool, rest = pushRestTilt(M, ax, az, ry);
      if (T.lean) return rest + T.tilt * smoothstep(1 - M.up);
      if (T.carry === undefined) return rest + (M.working ? 0 : T.tilt || 0);
      const y = T.grip[1] - T.axle[0], len = Math.hypot(y, T.axle[1]);
      const up = (keloGroup.position.y - pushGround(ax, az)) / PUSH_U + T.carry - T.axle[0];
      return Math.max(rest + 0.03, Math.min(0.45, Math.asin(Math.max(-1, Math.min(1, up / len))) - Math.atan2(y, T.axle[1])));
    }
// How far its axle rolls ahead of him as it is tipped back (units)
function pushLeanRoll(T) { return pushGripAt(T, 0)[1] - pushGripAt(T, T.tilt)[1]; }
// A straight step ahead (minus: back) with what he holds, not turning: `d` units
async function pushStraight(d) {
      const m = keloMotion, p = state.botPos, h = keloGroup.rotation.y, held = pushHeld;
      if (!held || Math.abs(d) < 0.02) return Boolean(held);
      const x = p.x + Math.sin(h) * d, z = p.z + Math.cos(h) * d;
      m.heading = h;
      state.targetPos = { x, z };
      pushRouteFace = { x, z, ry: h };   // (planned anew on the way: still facing so)
      pushRoute = { x, z, held, signature: obstacleSignature(), i: 0, s: 0, v: 0, w: 0, pieces: [{ x: p.x, z: p.z, h, d }], end: { x, z, h }, fixed: true };
      return choreGo(x, z, 0.06, 20000);
    }
// Stand it up on its foot (or tip it back onto its wheels), stepping with it so that its wheels stay about where they are
async function pushLean(up) {
      const M = pushHeld;
      if (!M || !M.tool.lean || M.upWant === (up ? 1 : 0)) return Boolean(M);
      M.upWant = up ? 1 : 0;
      await pushStraight(pushLeanRoll(M.tool) * (up ? 1 : -1));
      for (let i = 0; i < 60 && pushHeld === M && M.up !== M.upWant; i++) await sleep(50);
      return pushHeld === M;
    }
// Put it with its axle over (ax, az), pointing ry, tipped th; its wheels roll by as much as it moved
function pushSet(M, ax, az, ry, th) {
      if (M.ax !== undefined) {
        const step = (ax - M.ax) * Math.sin(ry) + (az - M.az) * Math.cos(ry);
        if (Math.abs(step) < 1.5) for (const n in M.tool.spin) if (M.parts[n]) M.parts[n].rotation.x += step / (M.tool.spin[n] * PUSH_U);
      }
      M.ax = ax; M.az = az; M.ry = ry; M.th = th;
      M.group.position.set(ax, pushGround(ax, az), az);
      M.group.rotation.y = ry;
      M.tilt.rotation.x = th;
    }
// The point on the ground under its grips when it stands (what is saved)
function pushSpotOf(M) { const d = M.tool.axle[1] * PUSH_U; return { x: M.ax - Math.sin(M.ry) * d, z: M.az - Math.cos(M.ry) * d, ry: M.ry }; }
function pushStandAt(M, P) {
      const d = M.tool.axle[1] * PUSH_U, ax = P.x + Math.sin(P.ry) * d, az = P.z + Math.cos(P.ry) * d;
      M.ax = undefined;
      pushSet(M, ax, az, P.ry, pushRestTilt(M, ax, az, P.ry));
    }
// Its box as it stands with its grips over P ({ x, z, ry }), what lies on it too; null: its outline is not known
function pushBoxAt(M, P) {
      const boxes = typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[M.tool.file] : null;
      if (!boxes || !boxes.length) return null;
      const b = boxes.reduce((u, q) => [Math.min(u[0], q[0]), Math.min(u[1], q[1]), Math.max(u[2], q[2]), Math.max(u[3], q[3])], [9, 9, -9, -9]);
      if (M.goods) { const w = M.goods.w / 2; b[0] = Math.min(b[0], -w); b[2] = Math.max(b[2], w); b[3] = Math.max(b[3], heavyFront(M.goods) + M.goods.d); }
      const cx = (b[0] + b[2]) / 2 * PUSH_U, cz = (b[1] + b[3]) / 2 * PUSH_U, c = Math.cos(P.ry), s = Math.sin(P.ry);
      return obstacleBox(P.x + cx * c + cz * s, P.z - cx * s + cz * c, (b[2] - b[0]) / 2 * PUSH_U, (b[3] - b[1]) / 2 * PUSH_U, { rot: P.ry, pushTool: M.key });
    }
function pushObstacle(M, on) {
      if (M.obstacles.length) {
        worldObstacles = worldObstacles.filter(o => !M.obstacles.includes(o));
        obstacleVersion++;
        M.obstacles = [];
      }
      const box = on ? pushBoxAt(M, { ...pushSpotOf(M), ry: M.ry }) : null;
      if (!box) return;
      M.obstacles = [box];
      addObstacle(M.obstacles);
    }
function pushSync(key) {
      const M = pushTools[key];
      if (!M || M.held) return;
      const own = Boolean(pushToolOwned(key)), S = pushState();
      M.group.visible = own;
      if (!own) { delete S[key]; pushObstacle(M, false); return; }
      const saved = S[key], ok = saved && [saved.x, saved.z, saved.ry].every(Number.isFinite);
      // (one he already had in an older save stands at home; a new one is given its place by receivePushTool)
      // (its places are where they are now, whatever an older save says: the roller used to wait in the lake)
      const P = ok && saved.at === 'yard' ? saved : ok && saved.at === 'post' ? PUSH_POST[key] : PUSH_HOME[key];
      if (!ok) S[key] = { at: 'home', ...P };
      pushStandAt(M, P);
      pushObstacle(M, true);
    }
function buildPushTool(key) {
      const g = new THREE.Group(), tilt = new THREE.Group(), T = PUSH_TOOLS[key];
      g.name = 'pushTool:' + key;
      g.scale.setScalar(PUSH_U);
      tilt.position.set(0, T.axle[0], 0);
      g.add(tilt);
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(g);
      scene.add(g);
      const M = pushTools[key] = { key, tool: T, group: g, tilt, parts: {}, obstacles: [], held: false, working: false, heap: 0, heapWant: 0, tip: null, ease: null, th: 0, up: 1, upWant: 1, pull: T.hold, lastT: 0 };
      pushSync(key);
      buildingModelFile(T.file).then(tmpl => {
        if (!tmpl) return;
        const copy = tmpl.clone();
        copy.position.set(0, -T.axle[0], -T.axle[1]);
        tilt.add(copy);
        M.model = copy;
        for (const n in T.spin) { const p = copy.getObjectByName(n); if (p) M.parts[n] = chorePivot(p); }
        const load = copy.getObjectByName('load');
        if (load) {
          M.load = load;
          load.traverse(o => { if (o.isMesh) o.material = o.material.clone(); });
          pushHeapShow(M);
        }
      });
    }

// --- What is in the barrow ---------------------------------------------------------------------------------
const PUSH_TRAY_Y = 0.411;                  // the tray's floor
function pushHeapShow(M) {
      if (!M.load) return;
      M.load.visible = M.heap > 0.01;
      M.load.scale.set(1, Math.max(0.01, M.heap), 1);
      M.load.position.y = PUSH_TRAY_Y * (1 - M.heap);
    }
// Fill it (kind: gravel, asphalt, soil) to amount 0..1, or empty it; it rises or runs out over about a second
function pushHeap(kind, amount) {
      const M = pushTools.barrow;
      if (!M) return;
      if (kind && M.load) M.load.traverse(o => { if (o.isMesh) o.material.color.setHex(PUSH_HEAP[kind] || PUSH_HEAP.soil); });
      M.heapWant = Math.max(0, Math.min(1, amount));
    }
// Goods in the tray, in place of a heap (a big build's bags or boards, js/projects.js)
function pushCargo(obj) {
      const M = pushTools.barrow;
      if (!M || !obj) return null;
      lifeSize(obj, 1.4);
      obj.scale.divideScalar(PUSH_U);
      const box = new THREE.Box3().setFromObject(obj), w = box.max.x - box.min.x, d = box.max.z - box.min.z;
      if (!box.isEmpty() && w > d) obj.rotation.y = Math.PI / 2;       // (a long thing lies along it)
      obj.position.set(0, PUSH_TRAY_Y - (box.isEmpty() ? 0 : box.min.y) + 0.005 - M.tool.axle[0], 0.74 - M.tool.axle[1]);
      M.tilt.add(obj);
      return (M.cargo = obj);
    }

// --- In his hands --------------------------------------------------------------------------------------------
function pushGrips(M) {
      const T = M.tool, y = T.grip[1] - T.axle[0], z = -T.axle[1];
      M.group.updateMatrixWorld();
      // (the arm named "left" hangs at his -x side, js/kelo-body.js)
      M.tilt.localToWorld(pushHands.l.set(-T.grip[0], y, z));
      M.tilt.localToWorld(pushHands.r.set(T.grip[0], y, z));
      return pushHands;
    }
// How far his palms are from the grips, the worse of the two (units)
function pushPalmsOff(M) {
      const g = pushGrips(M);
      if (typeof keloPalmLocal !== 'function' || typeof keloLeftHand === 'undefined' || !keloLeftHand) return 0;
      return Math.max(keloGroup.localToWorld(keloPalmLocal(keloLeftHand, pushV)).distanceTo(g.l), keloGroup.localToWorld(keloPalmLocal(keloRightHand, pushV)).distanceTo(g.r));
    }
function pushHoldSpot(M, back) { const P = pushSpotOf(M); return { x: P.x - Math.sin(P.ry) * back, z: P.z - Math.cos(P.ry) * back }; }
// Standing where he cannot get behind its grips (against a parked snowmobile, a wall), as near as he came: which way can he face with it before him?
// The nearest to the way it stands; null: too far from it, or no room for it anywhere (BUG-513)
const PUSH_PULL = 1.4;
function pushPullWay(M, spot, box = null) {
      const p = state.botPos, own = box ? worldObstacles.filter(o => o === box || (o.drawn && obstacleProbe(box, o.x, o.z).d < 0.25)) : [];   // (its own box and squares)
      if (Math.hypot(p.x - spot.x, p.z - spot.z) > PUSH_PULL || typeof pushRouteRoom !== 'function') return null;
      for (let i = 0; i < 24; i++) {
        const h = M.ry + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12;
        if (pushRouteRoom(M.tool, { x: 1e6, z: 1e6, h: 0 }, { x: 1e6, z: 1e6 }, own)(p.x, p.z, h)) return h;
      }
      return null;
    }
// Walk up to it where it stands and take it by both grips. True once it is in his hands.
async function pushToolTake(key) {
      const M = pushTools[key];
      if (!M || !pushToolOwned(key)) return false;
      if (pushHeld === M) return true;
      if (typeof setCarriedObject === 'function') setCarriedObject(null);       // (both hands free; this lets go of another one too)
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      const a = pushHoldSpot(M, 1.5), b = pushHoldSpot(M, M.tool.hold - 0.12);   // (a walk ends up to 0.16 short of its spot: out of reach of the grips)
      let got = false;
      // (something else may walk him off just as he reaches for it: back to it then, never taken from a distance)
      for (let go = 0; go < 3 && !got; go++) {
        const near = await choreGo(a.x, a.z, 0.4, 240000);
        if (!near && Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z) > PUSH_PULL) return false;
        const box = M.obstacles[0];
        pushObstacle(M, false);
        if (!near || !(await choreStand(b.x, b.z, M.ry, 0.2))) {
          // (no getting behind it: he takes a grip from where he stands and pulls it round to him)
          const h = pushPullWay(M, b, box), grip = h === null ? null : M.group.position;
          if (h === null || !(await choreStand(state.botPos.x, state.botPos.z, Math.atan2(grip.x - state.botPos.x, grip.z - state.botPos.z), 0.3))) { pushObstacle(M, true); return false; }
          choreReach(() => pushGrips(M)); await sleep(600);
          state.botRotY = h; if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = h;
          got = true; break;
        }
        choreReach(() => pushGrips(M));
        await sleep(600);
        // (it is his once both palms are on the grips, not before)
        for (let i = 0; i < 40 && pushPalmsOff(M) > 0.12; i++) await sleep(40);
        got = pushPalmsOff(M) <= 0.32;
        if (!got) { choreLetGo(); pushObstacle(M, true); }
      }
      if (!got) return false;
      M.ease = { ax: M.ax, az: M.az, ry: M.ry, th: M.th, ran: keloClock() };
      M.held = true; M.working = false; M.pull = M.tool.hold; M.lastT = 0;
      pushHeld = M;
      pushState()[key] = { at: 'yard', ...pushSpotOf(M) };
      state.ridingSpeed = M.tool.pace;
      await sleep(650);
      if (M.tool.lean) await pushLean(false);
      return pushHeld === M;
    }
// The compactor or roller set to work (its plate down, shaking) or back on its transport wheels
// (speed: units per second the work wants, when it is known; never slower than a slow walk)
function pushWork(on, speed = 0) {
      const M = pushHeld;
      if (!M || !M.tool.work) return;
      M.working = on;
      state.ridingSpeed = on ? (speed ? Math.max(0.12, Math.min(M.tool.pace, speed / 4.9)) : M.tool.work) : M.tool.pace;
    }
// Let go of it: it settles onto its legs (or plate) where it stands
function pushToolLetGo(at = 'yard') {
      const M = pushHeld;
      if (!M) return;
      pushHeld = null;
      M.held = false; M.working = false; M.ease = null; M.tip = null; M.up = M.upWant = 1;
      M.settle = { th: M.th, ran: keloClock() };
      if (keloReach.fn) choreLetGo();
      state.ridingSpeed = 1;
      pushState()[M.key] = { at, ...pushSpotOf(M) };
      pushObstacle(M, true);
      if (at !== 'home') pushHomeSoon();
    }
// Lift the handles till the tray pours, down to `left` of the load, and lower them again (about 2.4 s)
async function pushTip(left = 0) {
      const M = pushHeld;
      if (!M || M.key !== 'barrow') return false;
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      M.tip = { ran: keloClock() };
      await sleep(900);
      M.heapWant = left;
      const cargo = left <= 0 ? M.cargo : null;
      await sleep(350);
      if (cargo) {
        // it slides out over the front onto the ground there
        M.cargo = null;
        scene.attach(cargo);
        const box = new THREE.Box3().setFromObject(cargo), from = cargo.position.clone(), q0 = cargo.quaternion.clone();
        const x = M.ax + Math.sin(M.ry) * 1.3, z = M.az + Math.cos(M.ry) * 1.3, low = box.isEmpty() ? 0 : cargo.position.y - box.min.y;
        const to = new THREE.Vector3(x, pushGround(x, z) + low * 0.9, z), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, M.ry, 0)), ran = keloClock();
        for (let k = 0; k < 1;) {
          k = Math.min(1, ran() / 450);
          cargo.position.lerpVectors(from, to, k); cargo.position.y = from.y + (to.y - from.y) * k * k;
          cargo.quaternion.copy(q0).slerp(q1, k);
          await sleep(16);
        }
        cargo.position.y += pushGround(x, z) - new THREE.Box3().setFromObject(cargo).min.y;
      }
      while (M.tip && pushHeld === M) await sleep(40);
      return cargo || true;
    }
// Walk to a spot of a job, with whatever he has in hand: as long as it takes while he pushes something
async function pushWalk(x, z, ms = 240000) {
      if (pushHeld) return choreGo(x, z, 0.35, ms);
      return walkToJobSpot({ x, z }, 30000);
    }
// A job's own walk: stopped on the way, the way is looked for anew, and the job goes on. One walk that did not get there ended the paving, the road built and the asphalt in the barrow (BUG-805)
const PUSH_AGAIN = { tries: 4, ms: 2000 };
async function pushWalkOn(x, z) {
      for (let n = 1; ; n++) {
        const held = pushHeld; if (await pushWalk(x, z)) return true;
        // (only held with what he pushes. Sent somewhere else meanwhile, or on foot without it, the job stops as ever)
        const t = state.targetPos, sent = !t || Math.hypot(t.x - x, t.z - z) > 1;
        if (n >= PUSH_AGAIN.tries || !held || pushHeld !== held || sent || state.isSleeping) return false;
        if (typeof pushRoute !== 'undefined') pushRoute = null;
        await sleep(PUSH_AGAIN.ms);
      }
    }
// The barrow emptied at the end of a road: left standing 2.6 units beside it, out of the way of the raking and packing
// (off: how far from its middle. The sprayer left where the priming ended held the dump truck with the hot mix, BUG-572)
// He chooses the place before he sets off: one the tool stands on with room, that he finds a way to with it, and that shuts nothing the job still needs. With the
// LA Trade Counter on one side of the road's end and the barrow on the other he set off into the building, let the roller go 1.7 off the end, and it shut the end
// for the barrow (BUG-742). Stopped on the way, he goes on to the next one with it.
const PUSH_ASIDE = { ends: 2.9, line: 1.2, tools: 1, plans: 8, tries: 4 };
function pushAsideSpots(e, off) {
      const dx = e.toX - e.x, dz = e.toZ - e.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
      // (t: along the road from its end, out over it when > 0; side: across it)
      const at = (t, side) => ({ x: e.toX + ux * t - uz * side, z: e.toZ + uz * t + ux * side });
      const near = [at(0, off), at(0, -off), ...(off > 5 ? [at(0, off * 1.5), at(0, -off * 1.5), at(0, off * 0.7), at(0, -off * 0.7)] : [])];
      const back = Math.min(len, 6), more = [];
      for (const k of [1, 1.5, 2, 3]) for (const [t, s] of [[0, k], [0, -k], [-back, k], [-back, -k], [k, 0], [k, k], [k, -k], [-len, k], [-len, -k], [-len - k * off, 0]]) more.push(at(t > 0 ? t * off : t, s * off));
      return near.concat(more);
    }
// Standing there (its box) it leaves both ends of the road free to turn at, the line to walk along, and what else of his stands or lies about in his reach
function pushAsideFree(e, off, box, M) {
      const d = p => obstacleProbe(box, p.x, p.z).d, C = PUSH_ASIDE, ends = Math.min(C.ends, off - 0.1);
      if (d(e) < ends || d({ x: e.toX, z: e.toZ }) < ends) return false;
      const n = Math.max(1, Math.ceil(Math.hypot(e.toX - e.x, e.toZ - e.z) / 0.5));
      for (let i = 0; i <= n; i++) if (d({ x: e.x + (e.toX - e.x) * i / n, z: e.z + (e.toZ - e.z) * i / n }) < C.line) return false;
      for (const k in pushTools) { const q = pushTools[k]; if (q !== M && !q.held && q.group.visible && d(pushHoldSpot(q, 1.5)) < C.tools) return false; }
      return typeof jobLaid === 'undefined' || !jobLaid.some(l => l.obj.parent && d(l.obj.position) < C.tools);
    }
// With it standing there: is there a way on foot from behind it to the road and to what he takes up next?
function pushAsideOpen(e, box, P, M) {
      const partial = currentPathPartial, version = obstacleVersion, list = worldObstacles, from = { x: P.x - Math.sin(P.ry) * 1.3, z: P.z - Math.cos(P.ry) * 1.3 };
      // (of a long road only the piece he works on next: a runway's far end is 600 u off)
      const L = Math.hypot(e.toX - e.x, e.toZ - e.z) || 1, k = Math.min(1, 12 / L), to = [{ x: e.toX - (e.toX - e.x) * k, z: e.toZ - (e.toZ - e.z) * k }, { x: e.toX, z: e.toZ }];
      for (const k in pushTools) { const q = pushTools[k]; if (q !== M && !q.held && q.group.visible && Math.hypot(q.ax - e.toX, q.az - e.toZ) < 15) to.push(pushHoldSpot(q, 1.5)); }
      worldObstacles = list.concat(box); obstacleVersion++;
      try { return !pointBlocked(from.x, from.z, { x: 999, z: 999 }) && to.every(t => { currentPathPartial = false; findPath(from, t); return !currentPathPartial; }); } finally { worldObstacles = list; obstacleVersion = version; currentPathPartial = partial; }
    }
// The way to a place with what he holds, a few milliseconds a frame: where he and it stand at its end ({ x, z, h }), null: none
async function pushAsideWay(M, spot, own = []) {
      const p = state.botPos, plan = pushRoutePlan(M.tool, { x: p.x, z: p.z, h: keloMotion.heading }, spot, null, own);
      for (;;) {
        const t0 = performance.now(); let q;
        do q = plan.next(); while (!q.done && performance.now() - t0 < PUSH_ROUTE.slice);
        if (q.done) return q.value ? q.value.pop() : null;
        await keloNextFrame();
        if (pushHeld !== M) return null;
      }
    }
async function pushAsideNext(e, off, tried) {
      // (what is drawn where it stands is itself: seen before he took hold of it, and in the list till he moves. With that before it no way led anywhere)
      const M = pushHeld, p = state.botPos, me = pushBoxAt(M, { ...pushSpotOf(M), ry: M.ry }), own = me ? worldObstacles.filter(o => o.drawn && obstacleProbe(me, o.x, o.z).d < 0.25) : [];
      const room = pushRouteRoom(M.tool, { x: p.x, z: p.z, h: keloMotion.heading }, { x: 1e6, z: 1e6 }, own), dirs = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6);
      let plans = 0;
      for (const S of pushAsideSpots(e, off)) {
        if (tried.some(q => Math.hypot(q.x - S.x, q.z - S.z) < 0.5) || pointBlocked(S.x, S.z, { x: 999, z: 999 }) || !dirs.some(h => room(S.x, S.z, h))) continue;
        if (++plans > PUSH_ASIDE.plans) break;
        const end = await pushAsideWay(M, S, own);
        if (pushHeld !== M) return null;
        if (!end) { tried.push(S); continue; }
        const P = { x: end.x + Math.sin(end.h) * M.tool.hold, z: end.z + Math.cos(end.h) * M.tool.hold, ry: end.h }, box = pushBoxAt(M, P);
        if (!box || (pushAsideFree(e, off, box, M) && pushAsideOpen(e, box, P, M))) return S;
        tried.push(S);
      }
      return null;
    }
async function pushAside(e, off = 2.6) {
      const M = pushHeld;
      if (!M) return;
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      const tried = [];
      let good = false;
      for (let i = 0; i < PUSH_ASIDE.tries && !good && pushHeld === M; i++) {
        const S = await pushAsideNext(e, off, tried);
        if (!S) break;
        tried.push(S);
        await pushWalk(S.x, S.z);
        if (pushHeld !== M) return;
        const P = { ...pushSpotOf(M), ry: M.ry }, box = pushBoxAt(M, P);
        good = !box || pushAsideFree(e, off, box, M);
      }
      if (pushHeld !== M) return;
      // (nowhere about: home with it, where that is not half the valley away)
      const H = PUSH_HOME[M.key];
      if (!good && H && Math.hypot(H.x - state.botPos.x, H.z - state.botPos.z) < 120 && (await pushParkAt(H)) && pushHeld === M) { pushToolLetGo('home'); await pushStepBack(M); return; }
      if (pushHeld !== M) return;
      pushToolLetGo();
      await pushStepBack(M);
    }
// What he pushes and has left standing on the road's line (the roller, at the end of the building), wheeled off beside it before he works along
// there: the barrow could not be tipped at that end, and the paving was given up (BUG-659)
const PUSH_ON_LINE = 1.5;
async function pushClear(e) {
      for (const key of Object.keys(pushTools)) {
        const M = pushTools[key], P = M && !M.held && pushToolOwned(key) ? pushSpotOf(M) : null;
        if (P && segDist(P.x, P.z, e) < PUSH_ON_LINE && await pushToolTake(key)) await pushAside(e, 4.6);   // (past where his hand tools are laid down, jobToolAside: with the rake against it he could not get behind it)
      }
    }
// Out from between its handles before it counts as in the way: he stood within its own box, no way was found from there, and beside the farm's
// road he stood for good (BUG-572)
async function pushStepBack(M, far = 1.3) {
      const p = { x: state.botPos.x, z: state.botPos.z }, dx = p.x - M.ax, dz = p.z - M.az, L = Math.hypot(dx, dz) || 1;
      pushObstacle(M, false);
      try {
        const to = [0, 0.5, -0.5, 1, -1].map(a => ({ x: p.x + (dx * Math.cos(a) - dz * Math.sin(a)) / L * far, z: p.z + (dx * Math.sin(a) + dz * Math.cos(a)) / L * far })).find(q => !pointBlocked(q.x, q.z, { x: 999, z: 999 }));
        if (to && (await walkToJobSpot(to, 8000)) === false) console.warn('pushtools: no step back from it');
      } finally { if (pushHeld !== M) pushObstacle(M, true); }
    }
// js/motion.js: how fast he turns with it (rad/s), or 0 with his hands free
function pushTurnCap() { return pushHeld ? pushHeld.tool.turn : typeof trolleyTurnCap === 'function' ? trolleyTurnCap() : 0; }

function pushFollow(M) {
      const T = M.tool, y = keloGroup.rotation.y, now = performance.now(), dt = Math.min(0.1, (now - (M.lastT || now)) / 1000);
      M.lastT = now;
      // tipped as his hands have it now (eased, so taking hold, setting to work and slopes are all smooth)
      if (M.up !== M.upWant) M.up = M.upWant > M.up ? Math.min(1, M.up + dt / 1.1) : Math.max(0, M.up - dt / 1.1);
      let want = pushCarryTilt(M, M.ax, M.az, y), rate = 7;
      if (M.tip) {
        const t = M.tip.ran() / 1000, k = t < 1.1 ? smoothstep(t / 1.1) : t < 1.5 ? 1 : 1 - smoothstep((t - 1.5) / 0.9);
        want += (PUSH_TIP - want) * k; rate = 20;
        if (t > 2.4) M.tip = null;
      }
      const th = M.th + (want - M.th) * (1 - Math.exp(-rate * dt));
      // (he draws it in when a shoulder goes back out of reach, as with the mower, js/chores.js)
      const g = pushGrips(M);
      const far = Math.max(keloLeftArm.getWorldPosition(pushV).distanceTo(g.l), keloRightArm.getWorldPosition(pushV).distanceTo(g.r));
      const pull = Math.max(0.3, Math.min(T.hold, M.pull + 0.72 - far));
      M.pull += (pull - M.pull) * (1 - Math.exp(-9 * dt));
      const d = M.pull - pushGripAt(T, th)[1];              // him to the axle
      let ax = keloGroup.position.x + Math.sin(y) * d, az = keloGroup.position.z + Math.cos(y) * d, ry = y;
      const E = M.ease;
      if (E) {
        const e = smoothstep(Math.min(1, E.ran() / 600));
        ax = E.ax + (ax - E.ax) * e; az = E.az + (az - E.az) * e; ry = E.ry + Math.atan2(Math.sin(y - E.ry), Math.cos(y - E.ry)) * e;
        if (e >= 1) M.ease = null;
      }
      pushSet(M, ax, az, ry, th);
      if (M.model) M.model.position.y = -T.axle[0] + (M.working ? (Math.sin(now * 0.31) * 0.5 + 0.5) * T.shake : 0);
      Object.assign(pushState()[M.key] || (pushState()[M.key] = { at: 'yard' }), pushSpotOf(M));
    }
function pushFrame() {
      for (const k in pushTools) {
        const M = pushTools[k];
        if (M.held) pushFollow(M);
        else if (M.settle) {
          const e = Math.min(1, M.settle.ran() / 350);
          pushSet(M, M.ax, M.az, M.ry, M.settle.th + (pushRestTilt(M, M.ax, M.az, M.ry) - M.settle.th) * smoothstep(e));
          if (M.model) M.model.position.y = -M.tool.axle[0];
          if (e >= 1) M.settle = null;
        }
        if (M.heap !== M.heapWant) {
          const s = Math.min(0.03, Math.abs(M.heapWant - M.heap));
          M.heap = Math.abs(M.heapWant - M.heap) < 0.005 ? M.heapWant : M.heap + Math.sign(M.heapWant - M.heap) * s;
          pushHeapShow(M);
        }
      }
    }

// Stand with it so that its grips are over P (a leaning one stood up there)
function pushParkSpot(P, back = pushHeld.tool.hold) {
      const b = back + (pushHeld.tool.lean ? pushLeanRoll(pushHeld.tool) : 0);
      return { x: P.x - Math.sin(P.ry) * b, z: P.z - Math.cos(P.ry) * b, ry: P.ry };
    }
async function pushParkAt(P, back = pushHeld.tool.hold) {
      const S = pushParkSpot(P, back);
      if (!(await choreStand(S.x, S.z, S.ry, 0.12))) return false;
      return pushHeld && pushHeld.tool.lean ? pushLean(true) : Boolean(pushHeld);
    }

// --- Home again ------------------------------------------------------------------------------------------------
function pushHomeSoon(delayMs = 4000) {
      if (typeof doWhenFree === 'function') doWhenFree(pushToolsHome, { key: 'push-home', delayMs });
    }
// Wheel one that is out back beside the Storehouse; the next one after that
let pushHomeFails = 0;
async function pushToolsHome() {
      if (!keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || state.riding) return false;
      const S = pushState(), rests = k => Boolean(pushTools[k].goods && typeof heavyRests === 'function' && heavyRests(pushTools[k].goods.rec)), key = Object.keys(PUSH_TOOLS).find(k => pushTools[k] && pushToolOwned(k) && S[k] && S[k].at !== 'home' && !rests(k));   // (what would not come home is left for a while, js/heavygoods.js)
      if (!key) return true;
      if (pushTools[key].goods) return heavyHome();   // (with something still on it)
      const M = pushTools[key], H = PUSH_HOME[key], fromPost = S[key].at === 'post', plain = pushToolOwned(key).replace(/^(an?|the|some)\s+/i, '').toLowerCase();
      state.isBusy = true;
      try {
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard beside his Storehouse';
        state.moodEmoji = '🛞';
        state.moodTitle = `Wheeling the ${plain} home`.slice(0, 80);
        state.speechBubble = fromPost ? `The ${plain} is here! I'll wheel it home.` : `The ${plain} goes back beside the Storehouse.`;
        renderAllUI();
        if (!(await pushToolTake(key))) return false;
        const back = M.tool.hold;
        // (round the Post Office's east side, as with the mower: NetNode Lane is too narrow)
        for (const [x, z] of fromPost && !pointBlocked(23.4, -4.8, { x: 999, z: 999 }) ? [[23.4, -4.8]] : []) if (!(await choreGo(x, z, 0.35, 240000)) || pushHeld !== M) return false;
        if (!(await pushParkAt(H, back)) || pushHeld !== M) return false;
        await sleep(300);
        pushToolLetGo('home');
        // the last few centimetres into its own place, as it settles
        S[key] = { at: 'home', ...pushSpotOf(M) };
        savePersistentBrainState();
        pushHomeFails = -1;
        return true;
      } finally {
        pushToolLetGo();
        state.isBusy = false;
        renderAllUI();
        pushHomeFails++;
        // (three tries that failed: other work first, and later each time)
        if (Object.keys(S).some(k => S[k] && S[k].at !== 'home' && pushTools[k])) pushHomeSoon(pushHomeFails < 3 ? 8000 : Math.min(40, 5 * Math.pow(2, Math.min(3, pushHomeFails - 3))) * 60000);
      }
    }
// js/agent.js receiveItem: it waits on the promenade; he wheels it home
function receivePushTool(name) {
      const key = pushToolKey(name);
      if (!key) return;
      state.unstoredItems = state.unstoredItems.filter(n => pushToolKey(n) !== key);
      if (pushHeld === pushTools[key] && pushHeld) return;
      if (!pushState()[key]) pushState()[key] = { at: 'post', ...PUSH_POST[key] };
      pushSync(key);
      pushHomeSoon();
    }

function buildPushTools3D() {
      if (pushTools.barrow || typeof scene === 'undefined' || !scene || !terrainGroundMesh) return;
      Object.keys(PUSH_TOOLS).forEach(buildPushTool);
      const S = pushState();
      if (Object.keys(S).some(k => S[k].at !== 'home')) pushHomeSoon(20000);
      keloEveryFrame(pushFrame);
      perfEvery(3000, () => Object.keys(pushTools).forEach(k => { if (!pushTools[k].held && pushTools[k].group.visible !== Boolean(pushToolOwned(k))) pushSync(k); }));
    }
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildPushTools3D(); } catch (e) { console.warn('push tools init', e); }
  }, 960));
}
