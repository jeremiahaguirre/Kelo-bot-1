// Kelo-bot-1 — js/chores.js
// Loaded after loadingbays.js. Chores round his house and the town (Jeremiah, 2026-12-21: "All of them").
// Here: mowing the lawn with a walk-behind battery mower he pushes with both hands.
//
// The tools are real-size Blender models (tools/blender/buildings/chore_tools.py; CC0): an EGO 21 in mower and
// a snow blower of the same make, kept in an open-ended yard shelter between his house and the Storehouse with
// the battery charger on its wall. He owns none of them until Jeremiah sends them through the Post Office.
//
// What is mown is a set of strips (CHORE_LAWNS), each with the time it was last cut and how far along; the
// height of the grass comes from that time, so it grows back over the days whether he is watching or not.
// Drawn as one thin sheet of coloured strips on the ground (alpha per vertex, no texture, no terrain rebuild)
// and as shorter tufts (js/scatter.js asks choreTuftHeight; while he mows the tufts under the deck are cut in
// place, a few numbers in their buffer).
//
// state.chores: { tools: { mower: { at, x, z, ry } }, battery, batteryAt, lawn: { stripKey: [cutAt, from, to, cutBefore] }, last, counts }

const CHORE_U = 1.6;                        // the models are in metres
const CHORE_SHELTER = { x: 3.3, z: -17.9 }; // its middle; open at the south end (in) and the north end (out)
const CHORE_BAY = { mower: CHORE_SHELTER.x - 0.5 * CHORE_U, blower: CHORE_SHELTER.x + 0.5 * CHORE_U };
const CHORE_BAR_Z = CHORE_SHELTER.z + 0.80 * CHORE_U; // where a parked machine's handle bar is
const CHORE_DRIVE = { minX: 1.5, maxX: 5.1, minZ: -19.9, maxZ: -9.6 };   // the worn earth way in from Main Street
const CHORE_TOOLS = {
  mower: { name: 'An electric lawn mower', re: /\blawn ?mower\b/i, file: 'chore-mower.glb', gripX: 0.15, gripY: 0.98,
    work: 1.28, bat: [0, 0.31, 1.28], wheels: { wheels_rear: 0.1143, wheels_front: 0.0889 }, axleZ: [0.92, 1.59] },
  blower: { name: 'An electric snow blower', re: /\bsnow ?(blower|thrower)\b/i, file: 'chore-snowblower.glb', gripX: 0.14, gripY: 0.871,
    work: 0.99, bat: [0, 0.365, 0.70], wheels: { wheels_rear: 0.0889 }, axleZ: [0.62, 1.05] }
};
const CHORE_CHARGER = { x: CHORE_SHELTER.x - 1.065 * CHORE_U, y: 0.995 * CHORE_U, z: CHORE_SHELTER.z };
const CHORE_HOLD = 0.48;                    // his middle to the handle bar (units): arms bent, bar at chest height
const CHORE_HOLD_MIN = 0.30;                // drawn in to him while he stops
const CHORE_PACE = 0.45;                    // of his walk: about 2.2 units a second, the mower's 3.1 mph top speed (1.39 m/s)
const CHORE_CUT_W = 0.533 * CHORE_U;        // the blade's width
const CHORE_LANE = 0.80;                    // strip to strip: a 5 cm overlap
const CHORE_TUFT_CUT = 0.10;                // a cut tuft's height scale (about 6 cm of grass)
const CHORE_REGROW_DAYS = 10;               // game days of summer growth from cut to overgrown

// The lawns, in strips. along: the axis he walks; from/to: the ends of the blade's way on it; pass: the order
// he takes the strips in and which way (1 = up the axis). over: how far past a strip's far end he walks when he
// goes up the axis (beside the house that is Main Street, where a lamppost stands 5 units from the grass: the
// two strips in line with it are both mown toward the street, so he never has to turn back on them there).
const CHORE_LAWNS = [
  { id: 'back', label: 'behind the houses', along: 'x', from: 8, to: -29, across: [-20.9, -21.7, -22.5, -23.3, -24.1], pass: [[0, -1], [1, 1], [2, -1], [3, 1], [4, -1]] },
  { id: 'house', label: 'beside the house', along: 'z', from: -19.6, to: -9.9, across: [-4.3, -3.5, -2.7, -1.9, -1.1, -0.3, 0.5], pass: [[0, 1], [2, -1], [1, 1], [3, -1], [4, 1], [5, -1], [6, 1]], over: 1.3 }
];

const choreMachines = {};                   // key -> { group, parts, obstacles, held, ... }
let choreShelterGroup = null, choreBatteryMesh = null, choreGround = null, choreStrips = null;
let choreRunning = null;                    // the chore he is on now
const choreHands = { l: new THREE.Vector3(), r: new THREE.Vector3() };
const choreBat = { at: 'charger', from: new THREE.Vector3(), to: new THREE.Vector3(), ran: null, ms: 0 };

// --- What is saved ------------------------------------------------------------------------------------
function choreState() {
      if (!state.chores || typeof state.chores !== 'object' || Array.isArray(state.chores)) state.chores = {};
      const C = state.chores;
      ['tools', 'lawn', 'last', 'counts'].forEach(k => { if (!C[k] || typeof C[k] !== 'object' || Array.isArray(C[k])) C[k] = {}; });
      return C;
    }
function choreToolOf(name) { return Object.keys(CHORE_TOOLS).find(k => CHORE_TOOLS[k].re.test(String(name || ''))) || null; }
function choreOwns(key) { return ownedItemNames().some(n => CHORE_TOOLS[key].re.test(n)); }
// Kept in the yard shelter, not on a Storehouse shelf (js/storehouse.js asks)
function keptInChoreShelter(name) { return Boolean(choreToolOf(name)) || ROOF_KIT.re.test(String(name || '')); }   // (js/solarwork.js: on his house's wall)

// --- The machines -------------------------------------------------------------------------------------
function choreFloor(x, z) { return typeof keloFloorAt === 'function' ? keloFloorAt(x, z) : getIslandGroundHeight(x, z); }
function choreBayPose(key) { return { x: CHORE_BAY[key], z: CHORE_BAR_Z, ry: Math.PI }; }
// A new one waits on the promenade east of the Post Office's door, its handle toward him as he comes out
// (east of the ferry pier, whose deck reaches the shore at x 8.1 to 12.9 once he has built it: at 12.4 the mower lay in it and he waded round the pier's
// end and never got to its bar, BUG-429. The blower one row nearer the lake, or he had to stand in the mower to get behind it)
function chorePostPose(key) { return key === 'mower' ? { x: 15, z: 8.3, ry: Math.PI / 2 } : { x: 17.5, z: 10.4, ry: Math.PI / 2 }; }

function choreMachinePlace(M, x, z, ry) {
      const fx = Math.sin(ry), fz = Math.cos(ry), T = M.tool, [a, b] = T.axleZ;
      const ya = choreFloor(x + fx * a * CHORE_U, z + fz * a * CHORE_U), yb = choreFloor(x + fx * b * CHORE_U, z + fz * b * CHORE_U);
      const slope = (yb - ya) / ((b - a) * CHORE_U);
      M.group.position.set(x, ya - slope * a * CHORE_U, z);
      M.group.rotation.set(-Math.atan(slope), ry, 0);
      M.x = x; M.z = z; M.ry = ry;
    }
function choreMachineObstacle(M, on) {
      if (M.obstacles.length) {
        worldObstacles = worldObstacles.filter(o => !M.obstacles.includes(o));
        obstacleVersion++;
        M.obstacles = [];
      }
      const boxes = on && typeof BUILDING_FOOTPRINTS !== 'undefined' ? BUILDING_FOOTPRINTS[M.tool.file] : null;
      if (!boxes || !boxes.length) return;
      // one box round the model's own footprint
      const b = boxes.reduce((u, q) => [Math.min(u[0], q[0]), Math.min(u[1], q[1]), Math.max(u[2], q[2]), Math.max(u[3], q[3])], [9, 9, -9, -9]);
      const cx = (b[0] + b[2]) / 2 * CHORE_U, cz = (b[1] + b[3]) / 2 * CHORE_U, c = Math.cos(M.ry), s = Math.sin(M.ry);
      M.obstacles = [obstacleBox(M.x + cx * c + cz * s, M.z - cx * s + cz * c, (b[2] - b[0]) / 2 * CHORE_U, (b[3] - b[1]) / 2 * CHORE_U, { rot: M.ry, chore: M.key })];
      addObstacle(M.obstacles);
    }
// Stand it where it is saved to be; a tool he doesn't own isn't there
function choreMachineSync(key) {
      const M = choreMachines[key];
      if (!M || M.held) return;
      const own = choreOwns(key), T = choreState().tools;
      M.group.visible = own;
      if (!own) { delete T[key]; choreMachineObstacle(M, false); return; }
      const saved = T[key];
      const ok = saved && [saved.x, saved.z, saved.ry].every(Number.isFinite);
      // (never fetched yet, or left where the ferry pier's foot is: an old save's stands where a new one does)
      const post = !saved || saved.at !== 'shelter' && (!ok || saved.at === 'post' || saved.x > 7.5 && saved.x < 13.5 && saved.z > 7.5);
      const P = post ? chorePostPose(key) : saved.at === 'shelter' ? choreBayPose(key) : saved;
      if (post) T[key] = { at: 'post', ...P };
      choreMachinePlace(M, P.x, P.z, P.ry);
      choreMachineObstacle(M, true);
    }
function choreMachineSave(M, at) { choreState().tools[M.key] = { at, x: M.x, z: M.z, ry: M.ry }; }

// A wheel (or the auger) turns about its own axle: hang the part on a pivot at the axle's middle
function chorePivot(node) {
      const box = new THREE.Box3();
      node.traverse(o => { if (o.isMesh) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox); } });
      const c = box.getCenter(new THREE.Vector3());
      const pivot = new THREE.Group();
      pivot.position.copy(c);
      node.parent.add(pivot);
      pivot.add(node);
      node.position.sub(c);
      return pivot;
    }
function buildChoreMachine(key) {
      const g = new THREE.Group();
      g.name = 'chore:' + key;
      g.scale.setScalar(CHORE_U);
      g.rotation.order = 'YXZ';
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(g);
      scene.add(g);
      const M = choreMachines[key] = { key, tool: CHORE_TOOLS[key], group: g, spin: {}, obstacles: [], held: false, x: 0, z: 0, ry: 0, ease: null, pull: CHORE_HOLD, lastT: 0 };
      choreMachineSync(key);
      buildingModelFile(M.tool.file).then(tmpl => {
        if (!tmpl) return;
        const copy = tmpl.clone();
        g.add(copy);
        const part = n => copy.getObjectByName(n);
        Object.keys(M.tool.wheels).concat('auger').forEach(n => { const p = part(n); if (p) M.spin[n] = chorePivot(p); });
        const bat = part('battery');
        if (bat) {
          if (!choreBatteryMesh) {
            // one battery for both machines, its origin at the middle of its base
            choreBatteryMesh = new THREE.Group();
            const b = bat.clone();
            b.position.set(-M.tool.bat[0], -M.tool.bat[1], -M.tool.bat[2]);
            choreBatteryMesh.add(b);
            choreBatteryMesh.scale.setScalar(CHORE_U);
            if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(choreBatteryMesh);
            scene.add(choreBatteryMesh);
          }
          bat.parent.remove(bat);
        }
        choreBatteryPlace();
      });
    }

// --- The battery: on the charger, in his hands, or in a machine ------------------------------------------
const choreV = new THREE.Vector3();
function choreBatterySpot(at, out) {
      const M = choreMachines[at];
      if (M) return M.group.localToWorld(out.set(M.tool.bat[0], M.tool.bat[1], M.tool.bat[2]));
      if (at === 'hands') {
        const y = keloGroup.rotation.y, k = keloGroup.scale.x || 1;
        return out.set(keloGroup.position.x + Math.sin(y) * 0.46 * k, keloGroup.position.y + 1.02 * k, keloGroup.position.z + Math.cos(y) * 0.46 * k);
      }
      const G = choreState().batteryAt;
      if (at === 'ground' && G) return out.set(G.x, choreFloor(G.x, G.z), G.z);
      return out.set(CHORE_CHARGER.x, choreShelterGroup.position.y + CHORE_CHARGER.y, CHORE_CHARGER.z);
    }
function choreBatteryPlace() {
      if (!choreBatteryMesh || !choreShelterGroup) return;
      choreBatteryMesh.visible = Object.keys(CHORE_TOOLS).some(choreOwns);
      const p = choreBatterySpot(choreBat.at, choreV);
      if (choreBat.ms) {
        const k = Math.min(1, choreBat.ran() / choreBat.ms), e = k * k * (3 - 2 * k);
        p.lerpVectors(choreBat.from, p.clone(), e);
        p.y += Math.sin(k * Math.PI) * 0.12;
        if (k >= 1) choreBat.ms = 0;
      }
      choreBatteryMesh.position.copy(p);
      const M = choreMachines[choreBat.at];
      choreBatteryMesh.rotation.y = M ? M.ry : choreBat.at === 'hands' ? keloGroup.rotation.y : 0;
    }
// His hands on the battery's two sides
function choreBatteryHands() {
      const p = choreBatteryMesh.position, y = keloGroup.rotation.y, k = 0.075 * CHORE_U;
      choreHands.l.set(p.x - Math.cos(y) * k, p.y + 0.12, p.z + Math.sin(y) * k);
      choreHands.r.set(p.x + Math.cos(y) * k, p.y + 0.12, p.z - Math.sin(y) * k);
      return choreHands;
    }
async function choreBatteryMove(to, ms = 1100) {
      choreBat.from.copy(choreBatteryMesh.position);
      choreBat.ran = keloClock(); choreBat.ms = ms; choreBat.at = to;
      while (choreBat.ms) await sleep(50);
    }

// --- Walking and pushing ---------------------------------------------------------------------------------
// Walk to (x, z), really there: false if the walk gives up, or something else takes his walk over
// (where the thing he goes to keeps his body off the very spot, to the nearest one he may stand on: js/solid.js solidStandSpot)
async function choreGo(x, z, tol = 0.3, ms = 90000, face = null) {
      const t0 = Date.now(), aim = { x, z };
      let looked = Infinity;
      let still = 0, last = null;
      state.targetPos = { x, z };
      while (Date.now() - t0 < ms) {
        if (typeof keloSeeingTo === 'function' && keloSeeingTo()) { still = 0; await sleep(100); continue; }   // (js/snowgear.js)
        let d = Math.hypot(state.botPos.x - x, state.botPos.z - z);
        // (seen as he comes near, and once more at the spot: what is about there may have been moved, or only just looked over)
        if (typeof solidStandSpot === 'function' && !choreRolls() && d < looked && d < 3) {
          looked = d > 0.8 ? 0.8 : 0;
          const s = solidStandSpot(aim.x, aim.z, face);
          // (and off a building's edge as far as he keeps from it on foot: js/scene.js walkGoalFor)
          const w = walkGoalFor(s || aim), off = Math.hypot(w.x - aim.x, w.z - aim.z), to = s && Math.hypot(w.x - s.x, w.z - s.z) > tol && off <= 0.6 ? w : s;
          if (to && (to.x !== x || to.z !== z)) { x = to.x; z = to.z; d = Math.hypot(state.botPos.x - x, state.botPos.z - z); }
        }
        if (d < tol && !(typeof pushRouteOn === 'function' && pushRouteOn())) return true;   // (a pushed tool is still being turned there)
        if (state.targetPos.x !== x || state.targetPos.z !== z) state.targetPos = { x, z };
        still = last && !(typeof pushRoute !== 'undefined' && pushRoute && pushRoute.plan) && Math.hypot(last.x - state.botPos.x, last.z - state.botPos.z) < 0.005 ? still + 1 : 0;
        last = { x: state.botPos.x, z: state.botPos.z };
        if (still > 80) return d < tol + 0.3;       // (eight seconds without a step)
        await sleep(100);
      }
      return false;
    }
// (a thing on wheels before him goes where it is pushed: its spot is the one asked for)
function choreRolls() { return (typeof pushHeld !== 'undefined' && Boolean(pushHeld)) || Object.values(choreMachines).some(M => M && M.held); }
async function choreStand(x, z, face, tol) {
      if (typeof pushRouteAim === 'function') pushRouteAim(x, z, face);
      // (time for a long way behind a slow load, in snow too)
      if (!(await choreGo(x, z, tol, 90000 + Math.hypot(x - state.botPos.x, z - state.botPos.z) * 6000, face))) return false;
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.botRotY = face;
      if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = face;
      for (let i = 0; i < 40; i++) {
        const d = keloGroup.rotation.y - face;
        if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.08) break;
        await sleep(60);
      }
      return true;
    }
function choreReach(fn) {
      setKeloReach(fn, 60 * 60000);
      keloReach.walk = true;                 // (his hands stay on it while he walks, js/kelo-ik.js)
    }
function choreLetGo() {
      clearKeloReach();
      keloReach.walk = false;
    }
function choreHoldSpot(P, back = CHORE_HOLD) { return { x: P.x - Math.sin(P.ry) * back, z: P.z - Math.cos(P.ry) * back }; }
function choreGrips(M) {
      const T = M.tool;
      M.group.updateMatrixWorld();
      // (the arm named "left" hangs at his -x side, js/kelo-body.js: the other way round his arms cross)
      M.group.localToWorld(choreHands.l.set(-T.gripX, T.gripY, 0));
      M.group.localToWorld(choreHands.r.set(T.gripX, T.gripY, 0));
      return choreHands;
    }
// Take hold of the handle: up behind it, both hands on the bar, then it goes where he goes
async function choreGrab(M) {
      const a = choreHoldSpot(M, 1.5), b = choreHoldSpot(M);
      if (!(await choreGo(a.x, a.z, 0.4))) return false;
      choreMachineObstacle(M, false);
      if (!(await choreStand(b.x, b.z, M.ry, 0.25))) { choreMachineObstacle(M, true); return false; }
      choreReach(() => choreGrips(M));
      await sleep(700);
      M.ease = { x: M.x, z: M.z, ry: M.ry, ran: keloClock() };
      M.held = true; M.pull = CHORE_HOLD; M.lastT = 0;
      state.ridingSpeed = CHORE_PACE;
      return true;
    }
// Let go of it where it stands (at: 'shelter' when it is home in its bay)
function choreRelease(M, at = 'yard') {
      M.held = false; M.on = false; M.ease = null;
      choreLetGo();
      state.ridingSpeed = 1;
      choreMachineObstacle(M, true);
      choreMachineSave(M, at);
    }
function choreFollow(M) {
      // As he brakes or turns, his body twists and one shoulder goes back out of reach of the bar: he draws the
      // machine in to him then, by up to 11 cm, and lets it out again as he walks on
      const y = keloGroup.rotation.y, k0 = keloGroup.scale.x || 1, now = performance.now(), dt = Math.min(0.1, (now - (M.lastT || now)) / 1000);
      M.lastT = now;
      const g = choreGrips(M);
      const far = Math.max(keloLeftArm.getWorldPosition(choreV).distanceTo(g.l), keloRightArm.getWorldPosition(choreV).distanceTo(g.r)) / k0;
      const want = Math.max(CHORE_HOLD_MIN, Math.min(CHORE_HOLD, M.pull + 0.76 - far));
      M.pull += (want - M.pull) * (1 - Math.exp(-9 * dt));
      const d = M.pull * k0;
      let x = keloGroup.position.x + Math.sin(y) * d, z = keloGroup.position.z + Math.cos(y) * d, ry = y;
      const E = M.ease;
      if (E) {
        const k = Math.min(1, E.ran() / 600), e = k * k * (3 - 2 * k), dy = Math.atan2(Math.sin(ry - E.ry), Math.cos(ry - E.ry));
        x = E.x + (x - E.x) * e; z = E.z + (z - E.z) * e; ry = E.ry + dy * e;
        if (k >= 1) M.ease = null;
      }
      const step = (x - M.x) * Math.sin(ry) + (z - M.z) * Math.cos(ry);
      choreMachinePlace(M, x, z, ry);
      for (const n in M.tool.wheels) if (M.spin[n]) M.spin[n].rotation.x += step / (M.tool.wheels[n] * CHORE_U);
      if (M.on && M.spin.auger) M.spin.auger.rotation.x += 0.35;
    }
// Roll it the last hand's breadth into its bay, his hands on it, then let go
async function chorePark(M) {
      const P = choreBayPose(M.key), h = choreHoldSpot(P);
      if (!(await choreGo(P.x, P.z + CHORE_HOLD + 3.2, 0.35))) return false;
      if (!(await choreStand(h.x, h.z, P.ry, 0.2))) return false;
      const F = { x: M.x, z: M.z, ry: M.ry }, ran = keloClock();
      M.held = false;
      for (let k = 0; k < 1;) {
        k = Math.min(1, ran() / 700);
        const e = k * k * (3 - 2 * k), dy = Math.atan2(Math.sin(P.ry - F.ry), Math.cos(P.ry - F.ry));
        choreMachinePlace(M, F.x + (P.x - F.x) * e, F.z + (P.z - F.z) * e, F.ry + dy * e);
        await sleep(16);
      }
      choreRelease(M, 'shelter');
      return true;
    }

// The battery off the charger and into the machine, or back again. He kneels at the machine's west side.
function choreBatterySide(M) {
      const T = M.tool, k = 0.52 * CHORE_U, c = Math.cos(M.ry), s = Math.sin(M.ry), zb = T.bat[2] * CHORE_U;
      const at = q => ({ x: M.x + s * zb + c * q * k, z: M.z + c * zb - s * q * k });
      const a = at(1), b = at(-1), p = a.x < b.x ? a : b;
      return { ...p, face: Math.atan2(M.x + s * zb - p.x, M.z + c * zb - p.z) };
    }
async function choreBatteryTo(where) {
      const from = choreBat.at;
      if (from === where) return true;
      const go = async at => {
        const M = choreMachines[at], G = choreState().batteryAt;
        if (at === 'ground' && G) {
          const a = Math.atan2(G.x - state.botPos.x, G.z - state.botPos.z);
          if (!(await choreStand(G.x - Math.sin(a) * 0.75, G.z - Math.cos(a) * 0.75, a, 0.2))) return false;
          keloDoing('inspect'); await sleep(900);
          return true;
        }
        if (!M) return choreStand(CHORE_CHARGER.x - 0.62, CHORE_CHARGER.z, Math.PI / 2, 0.25);
        choreMachineObstacle(M, false);
        const s = choreBatterySide(M);
        const ok = await choreStand(s.x, s.z, s.face, 0.2);
        if (ok) { keloDoing('inspect'); await sleep(900); }
        return ok;
      };
      const up = async at => { if (at === 'charger') return; keloDoing(null); await sleep(800); if (choreMachines[at]) choreMachineObstacle(choreMachines[at], true); };
      if (from !== 'hands') {
        if (!(await go(from))) return false;
        choreReach(choreBatteryHands);
        await sleep(700);
        await choreBatteryMove('hands');
        await up(from);
      }
      if (!(await go(where))) return false;        // (still in his hands: the caller puts it back)
      await choreBatteryMove(where);
      await sleep(250);
      choreLetGo();
      await up(where);
      choreState().battery = where;
      return true;
    }

// --- The lawn: strips, how tall the grass is, and how it is drawn ---------------------------------------
function choreStripList() {
      if (choreStrips) return choreStrips;
      choreStrips = [];
      CHORE_LAWNS.forEach(L => L.across.forEach((c, i) => choreStrips.push({ key: L.id + ':' + i, lawn: L, i, c, a: Math.min(L.from, L.to), b: Math.max(L.from, L.to), g0: 1, g1: 1, at: -1e9 })));
      return choreStrips;
    }
// How grown the grass is since it was cut at `t`: 0 just cut .. 1 overgrown. Fast in spring, none in winter.
const CHORE_GROWTH = { Spring: 1.3, Summer: 1, Autumn: 0.5, Winter: 0 };
function choreGrownSince(t, now = Date.now()) {
      if (!Number.isFinite(t) || t <= 0) return 1;
      let g = 0;
      for (let d = Math.max(0, t); d < now && g < 1; d += WORLD_DAY_MS) g += CHORE_GROWTH[worldNow(d).season] * Math.min(1, (now - d) / WORLD_DAY_MS) / CHORE_REGROW_DAYS;
      return Math.min(1, g);
    }
// A strip's growth on its cut part and on the rest of it, worked out at most once a minute
function choreStripRead(s) {
      const now = Date.now();
      if (now - s.at < 60000) return s;
      const r = choreState().lawn[s.key];
      s.at = now;
      s.g0 = r ? choreGrownSince(r[0], now) : 1;
      s.g1 = r ? choreGrownSince(r[3], now) : 1;
      s.r = r || null;
      return s;
    }
// 0..1 at a spot of lawn, or null off the lawns
function choreGrownAt(x, z) {
      if (x < -29.5 || x > 8.5 || z < -24.6 || z > -9.4) return null;
      const list = choreStripList();
      for (let k = 0; k < list.length; k++) {
        const s = list[k], X = s.lawn.along === 'x', u = X ? x : z, v = X ? z : x;
        if (Math.abs(v - s.c) > CHORE_LANE / 2 || u < s.a || u > s.b) continue;
        choreStripRead(s);
        return s.r && u >= s.r[1] && u <= s.r[2] ? s.g0 : s.g1;
      }
      return null;
    }
// js/scatter.js: the height scale a grass tuft gets here; 0 = none (the worn way to the shelter)
function choreTuftHeight(x, z, h) {
      if (x > CHORE_DRIVE.minX && x < CHORE_DRIVE.maxX && z > CHORE_DRIVE.minZ && z < CHORE_DRIVE.maxZ) return 0;
      const g = choreGrownAt(x, z);
      return g === null || g >= 1 ? h : Math.min(h, CHORE_TUFT_CUT + (h - CHORE_TUFT_CUT) * g);
    }
// Cut the tufts under the deck now: their height in the instance buffer, nothing rebuilt
function choreCutTufts(x, z) {
      if (typeof grassTufts === 'undefined' || !grassTufts || !grassTufts.visible) return;
      const a = grassTufts.instanceMatrix.array, r2 = (CHORE_CUT_W / 2) ** 2;
      let lo = -1, hi = -1;
      for (let i = 0, n = grassTufts.count; i < n; i++) {
        const o = i * 16, dx = a[o + 12] - x, dz = a[o + 14] - z;
        if (dx * dx + dz * dz > r2 || a[o + 5] <= CHORE_TUFT_CUT) continue;
        a[o + 5] = CHORE_TUFT_CUT;
        if (lo < 0) lo = i;
        hi = i;
      }
      if (lo < 0) return;
      const at = grassTufts.instanceMatrix;
      if (at.addUpdateRange) at.addUpdateRange(lo * 16, (hi - lo + 1) * 16);
      at.needsUpdate = true;
    }

// The strips' sheet: light where he mowed away from you, dark where he came back, fading as it grows
function buildChoreGround() {
      const pos = [], col = [], idx = [], STEP = 0.6;
      const h = (x, z) => { const y = terrainMeshHeightAt(x, z); return (y === null ? getAnalyticalGroundHeight(x, z) : y) + 0.012; };
      const quadStrip = (X, c, hw, a, b, rgb, soft) => {
        const n = Math.ceil((b - a) / STEP), first = pos.length / 3;
        for (let i = 0; i <= n; i++) for (let j = -1; j <= 1; j++) {
          const u = a + (b - a) * i / n, v = c + j * hw, x = X ? u : v, z = X ? v : u;
          pos.push(x, h(x, z), z);
          col.push(rgb[0], rgb[1], rgb[2], soft && (j || !i || i === n) ? 0 : rgb[3]);
          if (i < n && j < 1) {
            const p = first + i * 3 + j + 1, q = p + 3;
            if (X) idx.push(p, p + 1, q, q, p + 1, q + 1); else idx.push(p, q, p + 1, q, q + 1, p + 1);
          }
        }
        return [first, n];
      };
      choreStripList().forEach(s => {
        const light = s.lawn.pass.find(q => q[0] === s.i)[1] < 0;
        [s.v0, s.n] = quadStrip(s.lawn.along === 'x', s.c, CHORE_LANE / 2, s.a, s.b, light ? [0.36, 0.5, 0.16, 0] : [0.07, 0.17, 0.05, 0]);
      });
      for (const key in CHORE_BAY) quadStrip(false, CHORE_BAY[key], 0.95, CHORE_DRIVE.minZ, CHORE_DRIVE.maxZ, [0.30, 0.235, 0.16, 0.85], true);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      m.name = 'choreGround';
      m.receiveShadow = true;
      m.userData.castLocked = true;
      m.userData.noShadow = true;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      scene.add(m);
      choreGround = m;
      choreGroundRefresh();
    }
const CHORE_STRIPE_ALPHA = 0.34;
function choreStripPaint(s) {
      if (!choreGround) return;
      choreStripRead(s);
      const c = choreGround.geometry.attributes.color, snowed = currentSeason() === 'Winter';
      for (let i = 0; i <= s.n; i++) {
        const u = s.a + (s.b - s.a) * i / s.n;
        const g = s.r && u >= s.r[1] - 0.3 && u <= s.r[2] + 0.3 ? s.g0 : s.g1;
        const al = snowed ? 0 : CHORE_STRIPE_ALPHA * Math.max(0, 1 - g * 1.4);
        for (let j = 0; j < 3; j++) c.setW(s.v0 + i * 3 + j, al);
      }
      c.needsUpdate = true;
    }
function choreGroundRefresh() {
      if (!choreGround) return;
      // (the worn earth is under the snow in winter)
      const c = choreGround.geometry.attributes.color, list = choreStripList(), last = list[list.length - 1];
      const first = last.v0 + (last.n + 1) * 3, per = (c.count - first) / 2;
      for (let i = first; i < c.count; i++) {
        const k = (i - first) % per;
        c.setW(i, currentSeason() === 'Winter' || k % 3 !== 1 || k < 3 || k >= per - 3 ? 0 : 0.85);
      }
      list.forEach(s => { s.at = -1e9; choreStripPaint(s); });
    }

// --- Every frame, only while he has something in hand -----------------------------------------------------
const choreCut = { strip: null, dir: 1, tick: 0 };
function choreFrame() {
      let held = null;
      for (const k in choreMachines) if (choreMachines[k].held) held = choreMachines[k];
      if (held) choreFollow(held);
      if (held || choreRunning || choreBat.ms) choreBatteryPlace();
      if (!held || !held.on || !choreCut.strip || ++choreCut.tick % 4) return;
      const s = choreCut.strip, X = s.lawn.along === 'x', w = held.tool.work * CHORE_U;
      const x = held.x + Math.sin(held.ry) * w, z = held.z + Math.cos(held.ry) * w, u = X ? x : z, v = X ? z : x;
      if (Math.abs(v - s.c) > 0.45 || u < s.a - 0.5 || u > s.b + 0.5) return;
      const L = choreState().lawn, now = Date.now();
      let r = L[s.key];
      const half = CHORE_CUT_W / 2, lo = Math.max(s.a, u - half), hi = Math.min(s.b, u + half);
      if (!r || choreCut.fresh) { r = L[s.key] = [now, lo, hi, r ? r[0] : 0]; choreCut.fresh = false; }
      r[0] = now; r[1] = Math.min(r[1], lo); r[2] = Math.max(r[2], hi);
      s.at = -1e9;
      choreStripPaint(s);
      choreCutTufts(x, z);
    }

// --- Mowing --------------------------------------------------------------------------------------------------
// How grown the lawns are, 0..1 on average
function choreLawnGrowth() {
      const list = choreStripList();
      return list.reduce((n, s) => { choreStripRead(s); const cut = s.r ? (s.r[2] - s.r[1]) / (s.b - s.a) : 0; return n + s.g0 * cut + s.g1 * (1 - cut); }, 0) / list.length;
    }
// Why he can't mow just now, or null
function choreMowBlocked() {
      if (currentSeason() === 'Winter') return 'winter';
      if (typeof isRaining === 'function' && isRaining()) return 'rain';
      if (!choreOwns('mower')) return 'no mower';
      if (!choreMachines.mower || !choreBatteryMesh) return 'not ready';
      return null;
    }
const CHORE_WHY = {
  winter: 'The grass is asleep under the winter. There is nothing to mow until spring.',
  rain: 'The grass is soaking wet. A mower only tears it and clogs up, so I\'ll wait for it to dry.',
  busy: 'I\'m in the middle of something. I\'ll get to it after this.',
  'not ready': 'I can\'t get at the mower right now.',
  short: 'The lawn is still short. It doesn\'t need mowing yet.'
};
function choreSay(text, title, emoji) {
      state.speechBubble = text;
      if (title) state.moodTitle = title;
      if (emoji) state.moodEmoji = emoji;
      renderAllUI();
    }
// He doesn't own it: ask Jeremiah through the Post Office, and say so
function choreAskForTool(key, why) {
      const T = CHORE_TOOLS[key], plain = T.name.replace(/^an? /i, '');
      const waiting = hasOpenRequest(r => T.re.test(r.requestedGear || ''));
      const asked = waiting || addItemRequest(T.name, 'tool', why, 'Looking after the place');
      choreSay(waiting ? `I don't have ${T.name.toLowerCase()} yet. I've asked for one, so I'm waiting for it to come to the Post Office.`
        : asked ? `I don't have ${T.name.toLowerCase()}. I've written to ask for one.` : `I'd need ${T.name.toLowerCase()} for that, and I don't have one.`, `Needs ${/^[aeiou]/i.test(plain) ? 'an' : 'a'} ${plain}`, '📮');
    }

// Mow the lawn. Returns { ok, reason }: ok only when every strip was really mown and the mower is put away.
async function mowTheLawn(originLabel = 'Mowing the Lawn', opts = {}) {
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return { ok: false, reason: 'busy' };
      const no = choreMowBlocked();
      if (no) {
        if (no === 'no mower') choreAskForTool('mower', 'The grass round my house and behind the shops keeps growing. A small electric mower would let me keep it neat.');
        else choreSay(CHORE_WHY[no]);
        return { ok: false, reason: no };
      }
      if (choreLawnGrowth() < 0.15) { choreSay(CHORE_WHY.short); return { ok: false, reason: 'short' }; }
      const M = choreMachines.mower;
      const strips = choreStripList();
      let done = 0, home = false;
      choreRunning = 'mow';
      state.isBusy = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = 'the lawn';
      state.microPose = 'normal';
      try {
        choreSay('The grass is getting long. Time to get the mower out.', 'Getting the mower out', '🌿');
        // Out of the shelter by its north end, then the battery off the charger and into the deck
        if (!(await choreGrab(M))) return { ok: false, reason: 'cannot reach the mower' };
        if (choreState().tools.mower.at === 'shelter') { if (!(await choreGo(M.x, CHORE_BAR_Z - 4.0, 0.35))) return { ok: false, reason: 'way blocked' }; }
        choreRelease(M);
        if (!(await choreBatteryTo('mower'))) return { ok: false, reason: 'cannot fit the battery' };
        if (!(await choreGrab(M))) return { ok: false, reason: 'cannot reach the mower' };
        choreSay('Battery in, both hands on the bar. Up and down in straight lines.', 'Mowing the lawn', '🌿');
        M.on = true;
        const lead = CHORE_HOLD + M.tool.work * CHORE_U;    // his middle to the blade's
        for (const [L, i, d] of CHORE_LAWNS.flatMap(L => L.pass.map(([i, d]) => [L, i, d]))) {
          const s = strips.find(q => q.lawn === L && q.i === i);
          if (!s) continue;
          const X = L.along === 'x', from = d > 0 ? s.a : s.b, to = d > 0 ? s.b : s.a;
          const P = u => (X ? [u, s.c] : [s.c, u]);
          // line up behind the strip, then walk the blade along it and clear of its end
          choreCut.strip = null;
          if (!(await choreGo(...P(from - d * (lead + 0.4)), 0.3))) return { ok: false, reason: 'way blocked' };
          choreCut.strip = s; choreCut.fresh = true;
          if (!(await choreGo(...P(to - d * (lead - 0.3)), 0.3))) return { ok: false, reason: 'way blocked' };
          choreCut.strip = null;
          if (!(await choreGo(...P(to + d * (d > 0 && L.over || lead)), 0.3))) return { ok: false, reason: 'way blocked' };
          done++;
        }
        M.on = false;
        choreSay('That smell! Fresh-cut grass. Now the mower goes back.', 'Putting the mower away', '🌿');
        home = await choreStow(M);
        if (!home) return { ok: false, reason: 'could not put the mower away' };
        const C = choreState();
        C.last.mow = Date.now();
        C.counts.mow = (C.counts.mow || 0) + 1;
        state.happiness = Math.min(100, state.happiness + 5);
        state.calmLevel = Math.min(100, state.calmLevel + 6);
        choreSay('All mown, and the battery is back on its charger. Look at those stripes!', 'Mowed the lawn', '🌿');
        wishDiary(originLabel, '🌿 Mowed the lawn', `Dear Diary, I mowed the grass beside my house and behind the houses, ${done} strips, up one way and down the other. Then I put the battery on its charger and the mower back in its shelter.`, 'the lawn');
        savePersistentBrainState();
        return { ok: true, reason: '' };
      } finally {
        M.on = false; choreCut.strip = null;
        choreTidyUp(M);
      }
    }
// Battery to the charger first, on the way in from Main Street, then the machine into its bay
async function choreStow(M) {
      if (!(await choreGo(M.tool === CHORE_TOOLS.mower ? CHORE_BAY.mower : CHORE_BAY.blower, -8.2, 0.4))) return false;
      if (!(await choreGo(CHORE_BAY[M.key], -10.6, 0.4))) return false;
      choreRelease(M);
      if (!(await choreBatteryTo('charger'))) return false;
      if (!(await choreGrab(M))) return false;
      return chorePark(M);
    }
// Whatever happened, nothing stays half held: a machine stands where it was let go, his hands are free
function choreTidyUp(M) {
      if (M.held) choreRelease(M);
      else { choreMachineObstacle(M, true); state.ridingSpeed = 1; }
      choreLetGo();
      if (keloClip.hint === 'inspect') keloDoing(null);
      // (a battery still in his hands goes down on the ground in front of him; he picks it up from there next time)
      if (choreBat.at === 'hands') {
        const y = keloGroup.rotation.y, C = choreState();
        C.batteryAt = { x: state.botPos.x + Math.sin(y) * 0.75, z: state.botPos.z + Math.cos(y) * 0.75 };
        C.battery = 'ground';
        choreBatteryMove('ground', 900);
      }
      choreRunning = null;
      state.isBusy = false;
      renderAllUI();
    }

// Marks on its way through the vehicle yard, and whether nothing is parked on one
const CHORE_YARD_WAY = [[23.4, 7.9], [23.4, -1.8]];
function choreMarkFree([x, z]) {
      const spot = parkRoomBox([1.6, 1.6, 0], x, z, 0);
      return !state.vehicles.some(v => Number.isFinite(v.x) && v.id !== state.riding && vsInto(spot, parkRoomBox(parkRoomOf(v.kind, v), v.x, v.z, v.rotY), 0) > 0);
    }
// A new machine at the Post Office: he wheels it home to the shelter
async function choreBringHome(key) {
      const M = choreMachines[key], T = choreState().tools;
      if (!M || !choreOwns(key) || !T[key] || T[key].at === 'shelter') return { ok: false, reason: 'nothing to bring' };
      if (choreRunning || !keloIsFree() || state.isBusy || state.isPracticing || state.isSleeping) { choreBringLater(key, 60000); return { ok: false, reason: 'busy' }; }
      choreRunning = 'bring';
      state.isBusy = true;
      state.currentLocKey = 'custom';
      state.customPlaceName = 'the yard shelter';
      const plain = M.tool.name.replace(/^an? /i, '');
      try {
        choreSay(`The ${plain} is here! I'll wheel it home.`, `Bringing the ${plain} home`, '📦');
        if (!(await choreGrab(M))) return { ok: false, reason: 'cannot reach it' };
        // round the Post Office's east side (NetNode Lane is too narrow to turn a mower into), along Main Street and in
        // at the shelter's south end (west before the pickup's bay, z -2.9 to -6.3: the way led into it and he stopped there with the mower, BUG-429)
        // (a mark something is parked on is left out: the way finder goes round it. No way at all: back to where it stood, and later again)
        const from = M.z > 5, way = [...(from ? CHORE_YARD_WAY.filter(choreMarkFree) : []), ...(from ? [[8, -7.4]] : []), [CHORE_BAY[key], -8.2]];
        let through = true;
        for (const [x, z] of way) if (!(await choreGo(x, z, 0.4))) { through = false; break; }
        if (!through || !(await chorePark(M))) {
          choreSay(`I can't get the ${plain} through just now. I'll try again later.`);
          const back = !through && from && chorePostPose(key), h = back && choreHoldSpot(back);
          if (back && await choreGo(h.x, h.z, 0.5)) choreRelease(M, 'post');
          return { ok: false, reason: 'way blocked' };
        }
        choreSay(`There. The ${plain} has its own place now.`, `Put the ${plain} in the shelter`, '🏡');
        savePersistentBrainState();
        return { ok: true, reason: '' };
      } finally { choreTidyUp(M); if (T[key] && T[key].at !== 'shelter') choreBringLater(key, 600000); }
    }
function choreBringLater(key, delayMs) { doWhenFree(() => choreBringHome(key), { key: 'chore-home:' + key, delayMs }); }
// js/agent.js receiveItem: a yard machine doesn't go on a Storehouse shelf
function receiveChoreTool(name) {
      receiveRoofKit(name);
      const key = choreToolOf(name);
      if (!key) return;
      state.unstoredItems = state.unstoredItems.filter(n => choreToolOf(n) !== key);
      choreMachineSync(key);
      choreBatteryPlace();
      doWhenFree(() => choreBringHome(key), { key: 'chore-home:' + key });
    }

// --- On his own --------------------------------------------------------------------------------------------------
// The chance, each time he picks something to do, that he sees to a chore: none unless one is due
function choreChance() {
      const w = worldNow();
      if (w.hour < 9 || w.hour > 18 || choreRunning) return 0;
      const C = choreState();
      if (Date.now() - (C.last.own || 0) < WORLD_DAY_MS) return 0;       // one a day at the most
      return choreDueNow() ? 0.15 : 0;
    }
function choreDueNow() {
      if (currentSeason() !== 'Winter' && !(typeof isRaining === 'function' && isRaining()) && choreLawnGrowth() > 0.6) {
        if (choreOwns('mower')) return 'mow';
        if (!hasOpenRequest(r => CHORE_TOOLS.mower.re.test(r.requestedGear || ''))) return 'mow';   // (he asks for one, once)
      }
      if (currentSeason() === 'Winter' && snowSheet && snowLeft() > 0.6) {
        if (choreOwns('blower') || ownsSnowShovel() || !hasOpenRequest(r => CHORE_TOOLS.blower.re.test(r.requestedGear || ''))) return 'snow';
      }
      // (js/solarwork.js: the panel on his roof, dusty and in good light)
      if (solarKit.ready && !solarWeather() && solarDirt() > 0.6) {
        if (ownsRoofKit() ? choreState().roofKit === 'wall' : !hasOpenRequest(r => ROOF_KIT.re.test(r.requestedGear || ''))) return 'solar';
      }
      return null;
    }
async function choreOnMyOwn() {
      const due = choreDueNow();
      if (!due) return false;
      choreState().last.own = Date.now();
      return (await (due === 'snow' ? clearTheSnow : due === 'solar' ? cleanTheSolarPanels : mowTheLawn)('Looking After the Place')).ok;
    }

// --- Setting up ---------------------------------------------------------------------------------------------------
function buildChores3D() {
      if (choreShelterGroup || typeof scene === 'undefined' || !scene || !terrainGroundMesh) return;
      const S = CHORE_SHELTER, C = choreState();
      const g = new THREE.Group();
      g.name = 'choreShelter';
      // its posts go 0.25 m down, so it stands at its highest corner's ground and none hangs in the air
      let y = -Infinity;
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) y = Math.max(y, choreFloor(S.x + dx * 1.55, S.z + dz * 1.45));
      g.position.set(S.x, y, S.z);
      g.scale.setScalar(CHORE_U);
      scene.add(g);
      choreShelterGroup = g;
      buildingModelFile('chore-shelter.glb').then(t => { if (t) g.add(t.clone()); });
      addObstacle(buildingPropObstacles('chore-shelter.glb', S.x, S.z, 0, { choreShelter: true }));
      choreBat.at = choreMachines[C.battery] || CHORE_TOOLS[C.battery] && choreOwns(C.battery) || C.battery === 'ground' && C.batteryAt ? C.battery : 'charger';
      Object.keys(CHORE_TOOLS).forEach(buildChoreMachine);
      buildChoreGround();
      if (!state.riding && state.ridingSpeed === CHORE_PACE) state.ridingSpeed = 1;   // (a reload in the middle of a chore)
      Object.keys(CHORE_TOOLS).forEach(k => { const t = C.tools[k]; if (t && t.at !== 'shelter') choreBringLater(k, 20000); });   // (still at the Post Office, or set down on the way)
      keloEveryFrame(choreFrame);
      let season = currentSeason();
      perfEvery(60000, () => { if (!choreRunning) choreGroundRefresh(); });
      perfEvery(3000, () => {
        if (currentSeason() !== season) { season = currentSeason(); choreGroundRefresh(); }
        if (!choreRunning) Object.keys(CHORE_TOOLS).forEach(k => { if (choreMachines[k].group.visible !== choreOwns(k)) { choreMachineSync(k); choreBatteryPlace(); } });
      });
    }

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    try { buildChores3D(); } catch (e) { console.warn('chores init', e); }
  }, 950));
}
