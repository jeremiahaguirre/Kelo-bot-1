// Kelo-bot-1 — js/electronicsroll.js
// Loaded after electronicsmove.js. Floor 2's three small machines (AOI, mill, laser: 95 to 160 kg) go up on a hand pallet truck:
// they stand on their feet 162 mm and more off the floor, so its forks (85 mm at their lowest, 205 at their highest) go in under them from
// the front, and lift them 9 mm. Behind them, at the deck's edge, there is no room for him with a toe jack and skates.
// Model: assets/models/workshop/machine-mover.glb (tools/blender/workshop/machine_mover.py), metres.
// The truck has its place on floor 2, between the parts shelving and the elevator (LINE_TRUCK). He brings it down on the platform before the
// forklift comes with a machine (js/electronicscrate.js), and takes it back there afterwards.
// Where it is, in the save: state.workshop.line.truck = { at: 'park' | 'down' | 'lift' | 'up' | 'home', key, leg }: leg, the corner of that way it is past.
// NOT SWITCHED ON: only lineBringIn uses it, and only in a game with a record of the line (lineNewGame, js/electronicsmove.js).
const MV = { axle: 0.645 * WSH_U, gap: 0.02 * WSH_U, stand: 0.826 * WSH_U, stroke: 0.12, under: 0.196 - 0.085, pace: 1.1 };
// The way of each with it: [x, z of its rollers, the way he looks (degrees)], local; straight along its forks or a turn about its rollers.
// Worked out with 3 cm to spare against everything that stands there (.claude/handoffs/fix-factory-line7/line-roll.cjs)
// (the AOI starts farther east than its way needs: carried in at door 1 it is 2 m across, and has to pass the elevator's call button)
const LINE_ROLL = {
  aoi: [[5.12, 4.48, 270], [1.02, 4.48, 270], [1.02, 4.48, 225], [-0.18, 3.28, 225], [-0.18, 3.28, 180], [-0.18, 1.38, 180], [-0.18, 1.38, 225], [-2.68, -1.12, 225], [-2.68, -1.12, 270], [-2.88, -1.12, 270]],
  pcbmill: [[4.58, 4.454, 270], [1.08, 4.454, 270], [1.08, 4.454, 225], [-3.02, 0.354, 225], [-3.02, 0.354, 270], [-3.52, 0.354, 270]],
  laser: [[4.624, 4.426, 270], [1.024, 4.426, 270], [1.024, 4.426, 225], [-1.576, 1.826, 225], [-1.576, 1.826, 270], [-3.576, 1.826, 270]]
};
// From its place to the platform, forks first toward the gate (.claude/handoffs/fix-factory-line8/truck-way.cjs); the end is where that machine's way begins
const LINE_TRUCK = [[2.97, 6.954, 0], [2.97, 5.954, 0], [2.97, 5.954, 45], [2.87, 5.854, 45], [2.87, 5.854, -45], [4.27, 4.454, -45], [4.27, 4.454, -90], [4.58, 4.454, -90]];
function lineTruckWay(key) {
      const w = LINE_TRUCK.map(([x, z, d]) => ({ x, z, h: d * Math.PI / 180 })), S = lineRollWay(key)[0], d = S.z - 4.454;
      w[5].x -= d; w[5].z += d; w[6].x -= d; w[6].z += d; w[7].x = S.x; w[7].z += d;
      return w;
    }
// Back to its place from the machine it has let down there: out from under it first, never over the platform (the same script)
const LINE_HOME = {
  aoi: [[-1.304, -1.12, 270], [-1.304, -1.12, 225], [-0.13, 0.054, 225], [-0.13, 0.054, 180], [-0.13, 3.254, 180], [-0.13, 3.254, 90], [0.27, 3.254, 90], [0.27, 3.254, 45], [2.97, 5.954, 45], [2.97, 5.954, 0], [2.97, 6.954, 0]],
  pcbmill: [[-1.93, 0.354, 270], [-1.93, 0.354, 225], [0.27, 2.554, 225], [0.27, 2.554, 180], [0.27, 3.254, 180], [0.27, 3.254, 45], [2.97, 5.954, 45], [2.97, 5.954, 0], [2.97, 6.954, 0]],
  laser: [[-0.602, 1.826, 270], [-0.602, 1.826, 315], [-0.23, 1.454, 315], [-0.23, 1.454, 360], [-0.23, 3.154, 360], [-0.23, 3.154, 405], [2.97, 6.354, 405], [2.97, 6.354, 360], [2.97, 6.954, 360]]
};
function lineHomeWay(key) { const r = lineRollWay(key); return [r[r.length - 1], ...LINE_HOME[key].map(([x, z, d]) => ({ x, z, h: d * Math.PI / 180 }))]; }
function lineWayOf(at, key) { return at === 'down' ? lineTruckWay(key) : at === 'home' ? lineHomeWay(key) : lineRollWay(key); }
function mvF(h) { return { x: Math.sin(h), z: Math.cos(h) }; }
// Where the machine's middle, the forks' heel and he are with the rollers at p = { x, z, h }
function lineRollAt(key, p) {
      const f = mvF(p.h), m = smtSize(key).d / 2 + MV.gap - MV.axle, k = (d) => ({ x: p.x + f.x * d, z: p.z + f.z * d });
      return { machine: k(m), heel: k(-MV.axle), he: k(-MV.axle - MV.stand), ry: p.h + Math.PI };
    }
function lineRollWay(key) { return LINE_ROLL[key].map(([x, z, d]) => ({ x, z, h: d * Math.PI / 180 })); }
// The way in small pieces: a straight as it is, a turn every 0.1 rad
function lineRollPoses(way) {
      const out = [way[0]];
      for (let i = 1; i < way.length; i++) {
        const a = way[i - 1], b = way[i], n = Math.max(1, Math.ceil(Math.abs(b.h - a.h) / 0.1));
        for (let j = 1; j <= n; j++) out.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n, h: a.h + (b.h - a.h) * j / n });
      }
      return out;
    }

// One of the kit's things (skate, toejack, tug, pallettruck) as its own group, its zero on the floor; userData.parts and .marks once it is in
function moverPart(name) {
      const g = new THREE.Group();
      g.name = 'mover-' + name; g.userData = { moverPart: name, parts: {}, marks: {}, ready: false };
      const add = sc => {
        const o = sc && sc.getObjectByName(name);
        if (!o) return;
        const c = o.clone(true);
        c.position.set(0, 0, 0); c.scale.setScalar(WSH_U);
        c.traverse(q => {
          if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (typeof woodGlbMat === 'function') q.material = woodGlbMat(q.material); }
          else if (/^mark_/.test(q.name)) g.userData.marks[q.name.slice(5)] = q;
          else if (q !== c && !q.isMesh) { g.userData.parts[q.name] = q; q.userData.home = q.position.clone(); }
        });
        g.add(c); g.userData.ready = true;
      };
      const rec = wshGlb('machine-mover');
      if (rec.scene) add(rec.scene); else if (rec.promise) rec.promise.then(add);
      return g;
    }

// A machine on the pallet truck: rig = { key, truck, machine, at, up (0 to 1: how far the forks are pumped) }, both in wsGroup's space
function lineRig(key, floor = 1, opts = {}) {
      const rig = { key, truck: moverPart('pallettruck'), machine: opts.empty ? null : smtBareModel(key), at: opts.at || lineRollWay(key)[0], up: opts.up || 0, y: 0, on: !opts.empty };
      wsGroup.add(rig.truck);
      if (rig.machine) wsGroup.add(rig.machine);
      rig.truck.userData.solidWith = [rig.machine].filter(Boolean);
      rig.y = wsFloorY(floor) - wsGroup.position.y;
      lineRigSet(rig);
      return rig;
    }
function lineRigSet(rig, p = rig.at) {
      const q = lineRollAt(rig.key, p), up = rig.up * MV.stroke, L = rig.truck.userData.parts.pt_lift;
      rig.at = p;
      rig.truck.position.set(q.heel.x, rig.y, q.heel.z); rig.truck.rotation.y = q.ry;
      if (L) L.position.y = L.userData.home.y + up;
      if (!rig.on) return;
      rig.machine.position.set(q.machine.x, rig.y + Math.max(0, up - MV.under) * WSH_U, q.machine.z); rig.machine.rotation.y = q.ry;
    }
function lineRigDrop(rig) { [rig.truck, rig.machine].forEach(o => o && o.parent && o.parent.remove(o)); }
// (the marks are his left and right as he stands behind it)
function lineRigHands(rig) {
      const l = new THREE.Vector3(), r = new THREE.Vector3(), M = rig.truck.userData.marks;
      return () => { if (!M.pt_l) return null; rig.truck.updateMatrixWorld(true); M.pt_l.getWorldPosition(l); M.pt_r.getWorldPosition(r); return wshPair(l, r); };
    }
// Up on its pump, stroke by stroke, or down on its valve
async function lineRigPump(rig, to) {
      const from = rig.up, T = rig.truck.userData.parts.pt_tiller, n = 5;
      await wsAnimate(to > from ? 6000 : 1500, k => {
        const s = k * n, i = Math.min(n - 1, Math.floor(s)), u = s - i;
        rig.up = from + (to - from) * (to > from ? (i + Math.max(0, Math.min(1, u * 2 - 1))) / n : k * k * (3 - 2 * k));
        // (the tiller toward him and down, then back up, the forks rise as it comes back)
        if (T) T.rotation.x = to > from ? 0.17 * Math.sin(u * Math.PI) ** 2 : 0;
        lineRigSet(rig);
      });
    }
// Along poses, he behind it with his hands on the tiller: it is where his feet have got to (forth), or he walks back from it (pulling)
async function lineRigGo(rig, poses, site, y, onPose = null) {
      let was = 0;
      const he = poses.map(p => lineRollAt(rig.key, p).he), P = new THREE.Vector3(), S = wsGroup.position;
      const follow = () => {
        const path = indoorTrip.path;
        if (!path) return;
        const i = Math.max(1, Math.min(poses.length - 1, poses.length - path.length)), a = he[i - 1], b = he[i], d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        const u = Math.max(0, Math.min(1, 1 - Math.hypot(b.x - (indoorTrip.pos.x - S.x), b.z - (indoorTrip.pos.z - S.z)) / d)), p = poses[i - 1], q = poses[i], f = mvF(p.h);
        indoorTrip.back = (b.x - a.x) * f.x + (b.z - a.z) * f.z < -1e-3;
        if (onPose && i - 1 > was) onPose(was = i - 1);
        lineRigSet(rig, { x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, h: p.h + (q.h - p.h) * u });
      };
      indoorTrip.faceFn = () => { follow(); return rig.at.h; };
      try { await tripWalk(he.slice(1).map(p => siteToWorld(site, p.x, p.z, y)), MV.pace); lineRigSet(rig, poses[poses.length - 1]); } finally { indoorTrip.faceFn = null; indoorTrip.back = false; }
    }
// --- Where the truck and the machine stand between his trips ------------------------------------------------------
let lineTruckObj = null, lineStandObj = null, lineRigOn = false;
function lineTruckAt() { const l = lineRecord(), t = l && l.truck; return t && LINE_ROLL[t.key] && ['down', 'lift', 'up', 'home'].includes(t.at) ? t : { at: 'park' }; }
function lineTruckSet(t) { const l = lineRecord(); if (!l) return; l.truck = t; savePersistentBrainState(); }
function lineStandUse(key, obj) { lineStandObj = obj; obj.userData.lineStand = `${key}:lift`; }
// The platform on floor 1 is taken: a machine or its truck stands on it
function linePlatformTaken() { const l = lineRecord(); return Boolean(l && (lineTruckAt().at === 'lift' || LINE_ORDER.some(k => lineStep(k) === 'lift') || hvyOnPlatform())); }
function lineStandDrop() { [lineTruckObj, lineStandObj].forEach(o => o && o.parent && o.parent.remove(o)); lineTruckObj = lineStandObj = null; }
// The rollers' pose for what the save says
function lineTruckPose(t = lineTruckAt()) {
      if (t.at === 'park') { const [x, z, d] = LINE_TRUCK[0]; return { x, z, h: d * Math.PI / 180 }; }
      if (t.at === 'lift') return lineRollWay(t.key)[0];
      const w = lineWayOf(t.at, t.key); return w[Math.max(0, Math.min(w.length - 1, t.leg || 0))];
    }
function lineShow() {
      if (!lineRecord() || !wsGroup || !wsFloor2 || lineRigOn) return;
      const t = lineTruckAt(), key = LINE_ORDER.find(k => LINE_ROLL[k] && ['lift', 'up'].includes(lineStep(k))), at = lineTruckPose(t), q = lineRollAt(t.key || 'pcbmill', at), low = t.at === 'lift';
      const put = (o, x, y, z, ry) => { (low ? wsGroup : wsFloor2).add(o); o.position.set(x, y + (low ? WS_F1 : 0), z); o.rotation.y = ry; };
      if (!lineTruckObj) lineTruckObj = moverPart('pallettruck');
      put(lineTruckObj, q.heel.x, 0, q.heel.z, q.ry);
      const L = lineTruckObj.userData.parts.pt_lift, up = t.at === 'up' ? MV.stroke : 0;
      if (L) L.position.y = L.userData.home.y + up; else if (up) { const rec = wshGlb('machine-mover'); if (rec.promise) rec.promise.then(() => lineShow()); }
      const is = key ? `${key}:${lineStep(key)}` : null;
      if (lineStandObj && lineStandObj.userData.lineStand !== is) { if (lineStandObj.parent) lineStandObj.parent.remove(lineStandObj); lineStandObj = null; }
      if (is && !lineStandObj) { const o = lineStandObj = smtBareModel(key); o.userData.lineStand = is; put(o, q.machine.x, Math.max(0, up - MV.under) * WSH_U, q.machine.z, q.ry); }
    }
if (typeof buildWorkshop3D === 'function') {
  const baseBuildLine = buildWorkshop3D;
  buildWorkshop3D = function (...a) {
    const r = baseBuildLine(...a);
    try { if (lineRecord()) lineShow(); } catch (e) { console.warn('line on its way', e); }
    return r;
  };
}
// He walks round them; nobody else takes the platform meanwhile
if (typeof wsObstacles === 'function') {
  const baseObstaclesLine = wsObstacles;
  wsObstacles = function (floor) {
    const out = baseObstaclesLine(floor);
    if (!lineRecord() || lineRigOn || floor > 2) return out;
    const t = lineTruckAt(), low = t.at === 'lift';
    if ((floor === 1) !== low) return out;
    const p = lineTruckPose(t), f = mvF(p.h), key = LINE_ORDER.find(k => LINE_ROLL[k] && ['lift', 'up'].includes(lineStep(k)));
    [-1.35, -0.85, -0.35, 0.1].forEach(d => out.push({ x: p.x + f.x * d, z: p.z + f.z * d, r: 0.44, lift: low, contents: true, what: 'the pallet truck' }));
    if (key) { const m = lineRollAt(key, p), s = smtSize(key), r = Math.min(s.w, s.d) / 2, over = (Math.max(s.w, s.d) - 2 * r) / 2, sx = s.w > s.d ? Math.cos(m.ry) : Math.sin(m.ry), sz = s.w > s.d ? -Math.sin(m.ry) : Math.cos(m.ry); [-1, 1].forEach(k => out.push({ x: m.machine.x + sx * over * k, z: m.machine.z + sz * over * k, r, lift: low, contents: true, what: `the ${lineName(key)}` })); }
    return out;
  };
}
if (typeof wsChooseFloorRoute === 'function') {
  const baseRouteLine = wsChooseFloorRoute;
  wsChooseFloorRoute = function (...a) { return !lineRigOn && linePlatformTaken() ? 'stairs' : baseRouteLine(...a); };
}
if (typeof goIntoWorkshop === 'function') {
  const baseGoInLine = goIntoWorkshop;
  goIntoWorkshop = async function (plan = {}) {
    if (plan && plan.vehicle && linePlatformTaken()) { state.speechBubble = "A machine for floor 2 stands on the freight elevator. That has to wait."; renderAllUI(); return false; }
    return baseGoInLine(plan);
  };
}
if (typeof liftPalletNext === 'function') {
  const basePalletNextLine = liftPalletNext;
  liftPalletNext = function (...a) { return linePlatformTaken() ? null : basePalletNextLine(...a); };
}

// --- His trips with it ----------------------------------------------------------------------------------------
// One trip: into the Workshop, to its tiller on that floor, act(ctx, rig), and out. False when it did not come to its end
async function lineTrip(title, floor, act) {
      let done = false;
      await wshGlb('machine-mover').promise;
      await goIntoWorkshop({ title, stops: [{ floor, stand: null, act: async ctx => {
        const t = lineTruckAt(), at = lineTruckPose(t), he = lineRollAt(t.key || 'pcbmill', at).he, step = LINE_ORDER.find(k => LINE_ROLL[k] && ['lift', 'up'].includes(lineStep(k)));
        // (the platform has to be there where his way goes over it)
        if (floor === 2 && Math.abs((workshopTrip.liftY || 0) - (wsFloorY(2) - WS_F1)) > 0.01) ctx.stop.stand = await wsCallLift(ctx.site, { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z });
        lineShow();
        await ctx.walk(he.x, he.z);
        const rig = lineRig(step || t.key || 'pcbmill', floor, { empty: !step, at, up: t.at === 'up' ? 1 : 0 });
        lineRigOn = true; lineStandDrop();
        const free = wshHands(lineRigHands(rig)), from = indoorTrip.rotY, d = Math.atan2(Math.sin(at.h - from), Math.cos(at.h - from));
        indoorTrip.into = rig.truck;
        try {
          await ctx.animate(Math.abs(d) * 350 + 60, k => { indoorTrip.rotY = from + d * k; });
          await tripPause(500);
          done = await act(ctx, rig, wsFloorY(floor)) !== false;
        } finally {
          free(); indoorTrip.into = null; lineRigDrop(rig); lineRigOn = false; lineShow();
          ctx.stop.stand = Object.assign(ctx.stop.stand || {}, { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z });
        }
        return done;
      } }] });
      return done;
    }
// Along a way from corner `leg`, each corner saved once it is all off the platform (which is not up there after a reload)
async function lineAlong(ctx, rig, at, key, leg, y) {
      const way = lineWayOf(at, key), poses = [way[leg]], corner = [leg];
      for (let i = leg + 1; i < way.length; i++) lineRollPoses([way[i - 1], way[i]]).slice(1).forEach((p, j, a) => { poses.push(p); corner.push(j === a.length - 1 ? i : -1); });
      if (poses.length > 1) await lineRigGo(rig, poses, ctx.site, y, n => { const c = corner[n]; if (c > 0 && lineRollAt(key, way[c]).he.x < 3.5 && way[c].x < 3.2) { if (at === 'up') lineAdvance(key, 'up'); lineTruckSet({ at, key, leg: c }); } });
    }
async function lineRide(ctx, rig, to) {
      if (to > 1) { await wsBuildUpperAhead(to); workshopShowFloor(to, true); }
      await wsRideLift(to, [y => { indoorTrip.pos.y = y; rig.y = y - wsGroup.position.y; lineRigSet(rig); }]);
      workshopTrip.floor = to;
      await tripPause(1000);
    }
// Empty: from its place on floor 2 (or where it was left) down on the platform to floor 1
async function lineTruckDown(key) {
      const name = lineName(key), t = lineTruckAt();
      return lineTrip(`Fetching the pallet truck for the ${name}`, 2, async (ctx, rig, y) => {
        ctx.say('Bringing the pallet truck down from floor 2', `The ${name} goes up on it. It waits on the freight elevator.`);
        await lineAlong(ctx, rig, 'down', key, t.at === 'down' ? t.leg || 0 : 0, y);
        ctx.say('Freight elevator: down to floor 1 with the pallet truck');
        await lineRide(ctx, rig, 1);
        lineTruckSet({ at: 'lift', key });
        return true;
      });
    }
// From the platform to its place: pumped up, the ride, along its way, let down; and the truck home
async function lineTakeUp(key) {
      const name = lineName(key), start = lineStep(key), t = lineTruckAt();
      return lineTrip(`Taking the ${name} up to floor 2`, start === 'up' ? 2 : 1, async (ctx, rig, y) => {
        if (start === 'lift') {
          ctx.say(`Pumping the pallet truck up under the ${name}`, `The ${name} goes up to floor 2 on the pallet truck.`);
          await lineRigPump(rig, 1);
          ctx.say(`Freight elevator: up to floor 2 with the ${name}`);
          await lineRide(ctx, rig, 2);
          y = wsFloorY(2);
        }
        ctx.say(`Rolling the ${name} to its place on floor 2`);
        const leg = start === 'up' ? t.leg || 0 : 0;
        await lineAlong(ctx, rig, 'up', key, leg, y);
        ctx.say(`Letting the ${name} down in its place`);
        await lineRigPump(rig, 0);
        // (floor 2's own model of it in the same place, from now on)
        rig.on = false;
        lineRecord().truck = { at: 'home', key, leg: 0 };
        lineAdvance(key, 'placed');
        if (!wsModels[key]) wsBuildModel(WORKSHOP_MACHINES[key]);
        if (wsModels[key]) { wsGroup.remove(rig.machine); rig.machine = null; rig.truck.userData.solidWith = [wsModels[key]]; }
        await lineHomeRun(ctx, rig, key, 0, y);
        state.diaryEntries.unshift({ time: 'At the Workshop', location: 'his Workshop', mood: '🏭 A machine in its place', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, my ${name} stands in its place on floor 2. Out of its crate, in at door 1 on the forklift, up on the freight elevator and across the floor on the pallet truck.` });
        return true;
      });
    }
async function lineHomeRun(ctx, rig, key, leg, y) {
      ctx.say(leg ? 'Taking the pallet truck back to its place' : `Drawing the pallet truck out from under the ${lineName(key)}`);
      if (!leg) { await lineRigGo(rig, lineHomeWay(key).slice(0, 2), ctx.site, y); lineTruckSet({ at: 'home', key, leg: 1 }); ctx.say('Taking the pallet truck back to its place'); }
      await lineAlong(ctx, rig, 'home', key, Math.max(1, leg), y);
      lineTruckSet({ at: 'park' });
    }
async function lineTruckHome() {
      const t = lineTruckAt();
      if (t.at === 'park') return true;
      // (brought down for nothing, or its machine gone: up again first)
      return lineTrip('Taking the pallet truck back to its place', t.at === 'lift' ? 1 : 2, async (ctx, rig, y) => {
        if (t.at === 'home') { await lineHomeRun(ctx, rig, t.key, t.leg || 0, y); return true; }
        if (t.at === 'lift') { ctx.say('Freight elevator: up to floor 2 with the pallet truck'); await lineRide(ctx, rig, 2); y = wsFloorY(2); }
        const w = lineTruckWay(t.key), from = t.at === 'lift' ? w.length - 1 : t.leg || 0;
        ctx.say('Taking the pallet truck back to its place');
        await lineRigGo(rig, lineRollPoses(w.slice(0, from + 1).reverse()), ctx.site, y);
        lineTruckSet({ at: 'park' });
        return true;
      });
    }
