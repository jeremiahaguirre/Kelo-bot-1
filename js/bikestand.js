// Kelo-bot-1 — js/bikestand.js
// Loaded after garagehall.js. The bicycle's repair stand in the garage hall's bay 3 (WORKSHOP_MACHINES.bikestand, js/garage.js; Blender:
// tools/blender/workshop/garage.py bikestand). A bicycle's tires, brakes and frame were done on the lifts for cars, a car's wheel in his hands
// (BUG-674). He rides it in beside the stand, pulls its seat post up, lifts it across by bar and saddle and clamps it by the post, its wheels
// 0.42 m off the floor; done, it goes the same way back. Its place in the state stays the one on the floor (v.x, v.z): only the drawn
// bicycle hangs in the stand (bikeStandHold, after every drawing anew too).
const BIKE_STAND = { arm: 0.8, clampY: 1.84, floor: 2.5, him: 0.85, wheel: 0.95, off: 1.1, post: 0.208, open: 0.045 };   // units (1.6 a metre), open: metres. arm, clampY: garage.py BIKE_CLAMP; floor: where it is ridden to, out from the post; wheel: he before a wheel (at 0.85 his knee met the tire as he bent to it)
const BIKE_POST = { x: -0.2542, y: 1.0381, ux: -0.1948, uy: 0.9809, grip: 0.128 };   // the seat post out of the seat tube (bike.py sTop, su); grip: the clamp's middle, so far up the post's line
const bikeStandAt = { x: 0, up: 0, post: 0, jaw: 0 };   // how far it is: across to the clamp, up, the post out, the jaws shut (0..1)

// Its middle on the floor when he gets off (hall-local), nose to the back wall; and in the clamp
function bikeStandGround() { const a = WORKSHOP_MACHINES.bikestand.at; return { x: a.x + BIKE_STAND.floor, z: bikeStandMid().z }; }
function bikeStandMid() { const a = WORKSHOP_MACHINES.bikestand.at; return { x: a.x + BIKE_STAND.arm, z: a.z + BIKE_POST.x + BIKE_POST.ux * BIKE_POST.grip }; }
const bikeStandLift = () => BIKE_STAND.clampY - BIKE_POST.y - BIKE_POST.uy * BIKE_POST.grip;
function bikeStandMesh() { return (wnTrip.vehicle && vehicleMeshes[wnTrip.vehicle.id]) || null; }
// The drawn bicycle where bikeStandAt says
function bikeStandHold(mesh) {
      const v = wnTrip.vehicle, S = bikeStandAt, m = bikeStandMid(), at = hallToWorld(m.x, m.z), turn = Math.atan2(Math.sin(Math.PI / 2 - v.rotY), Math.cos(Math.PI / 2 - v.rotY));
      mesh.position.set(v.x + (at.x - v.x) * S.x, WORKSHOP_PAD_Y + HALL_FLOOR_Y + bikeStandLift() * S.up, v.z + (at.z - v.z) * S.x);
      mesh.rotation.y = v.rotY + turn * S.x;
      const c = mesh.userData.controls || findSeatPost(mesh), p = c && c.seatpost;
      if (p) { const r = p.userData.restAt || (p.userData.restAt = p.position.clone()), k = BIKE_STAND.post * S.post * r.y / BIKE_POST.y; p.position.set(r.x + BIKE_POST.ux * k, r.y + BIKE_POST.uy * k, r.z); }
    }
function findSeatPost(mesh) { let c = null; mesh.traverse(o => { if (!c && o.userData.controls && o.userData.controls.seatpost) c = o.userData.controls; }); return c; }
function bikeStandJaw(k) {
      const u = (hallMachineModel('bikestand') || { userData: {} }).userData; bikeStandAt.jaw = k;
      if (u.jaw) garageMove(u.jaw, 'z', -BIKE_STAND.open * k);
      if (u.crank) u.crank.rotation.z = -k * Math.PI * 4;
    }
// A point on the bicycle (metres in its own frame: nose +x, right side +z), in the world
function bikeStandPoint(x, y, z) { return bikeStandMesh().localToWorld(new THREE.Vector3(x * 1.6, y * 1.6, z * 1.6)); }
const bikeStandCtx = () => hallContext(indoorTrip.site, WORKSHOP_MACHINES.bikestand, hallMachineModel('bikestand'), null);
// He steps to d beside the bicycle's line at z (hall-local), and faces it: over the open floor first, the last step straight up to it
async function bikeStandStep(ctx, x, z, d = BIKE_STAND.him) {
      const k = hallHere(ctx.site);
      if (Math.abs(k.z - z) > 0.15 || Math.abs(k.x - x - d) > 0.4) { if (k.x - x < BIKE_STAND.off - 0.05 && Math.abs(k.x - x) < BIKE_STAND.off) await tripWalk([ctx.world(x + BIKE_STAND.off, k.z)], 1.4); await ctx.walk(x + BIKE_STAND.off, z); }
      await tripWalk([ctx.world(x + d, z)], 1.2);
      ctx.face(x, z);
    }
// Up into the clamp, or down out of it onto the floor beside the stand: by his own hands all the way
async function bikeStandTo(up) {
      const S = bikeStandAt, v = wnTrip.vehicle; if (!v || !indoorTrip.active || !indoorTrip.site || (up ? S.jaw === 1 : !(S.x || S.up || S.post || S.jaw))) return;
      const ctx = bikeStandCtx(), ease = k => k * k * (3 - 2 * k), G = ctx.site.group.position, mid = bikeStandMid(), hold = () => { const m = bikeStandMesh(); if (m) { bikeStandHold(m); m.updateMatrixWorld(true); } wnTrip.liftH = Math.max(bikeStandLift() * S.up, S.post ? 0.02 : 0); };
      const lineX = () => v.x - G.x + (mid.x - v.x + G.x) * S.x, zed = () => v.z - G.z + (mid.z - v.z + G.z) * S.x;
      const saddle = () => bikeStandPoint(-0.23 - 0.025 * S.post, 0.725 + 0.1275 * S.post, 0.075), post = () => bikeStandPoint(-0.10 - 0.025 * S.post, 0.725 + 0.1275 * S.post, 0.05), grip = () => bikeStandPoint(0.375, 0.935, 0.27), crank = () => { const c = hallMachineModel('bikestand').userData.crank; return c ? c.localToWorld(new THREE.Vector3(0.08, 0, 0.03)) : saddle(); };
      const step = async (title, ms, hands, fn, speech = null) => { ctx.say(title, speech); const free = wshHands(hands); try { await ctx.wait(500); await ctx.animate(ms, k => { fn(ease(k)); hold(); }); } finally { free(); } };
      const seat = k1 => { const k0 = S.post; return step(k1 ? 'Seat post up for the clamp' : 'Seat post back down', 1600, () => ({ l: saddle(), r: post() }), k => { S.post = k0 + (k1 - k0) * k; }, k1 ? 'Quick release open, the post up a hand and a half: the clamp holds it there, never by the frame.' : null); };
      const jaws = k1 => { const k0 = S.jaw; return step(k1 ? 'Clamping the seat post' : 'Opening the clamp', 1800, () => ({ l: grip(), r: crank() }), k => bikeStandJaw(k0 + (k1 - k0) * k)); };
      const raise = (k1, title, speech) => { const k0 = S.up; return step(title, 1300, () => ({ l: grip(), r: saddle() }), k => { S.up = k0 + (k1 - k0) * k; }, speech); };
      const across = async k1 => {
        const from = hallHere(ctx.site).x, x0 = v.x - G.x, D = lineX() - from, free = wshHands(() => { S.x = Math.max(0, Math.min(1, (hallHere(ctx.site).x + D - x0) / (mid.x - x0))); hold(); return { l: grip(), r: saddle() }; });
        indoorTrip.faceFn = () => -Math.PI / 2; indoorTrip.back = !k1;
        try { await tripWalk([ctx.world((k1 ? mid.x : x0) - D, hallHere(ctx.site).z)], 0.9); } finally { free(); indoorTrip.faceFn = null; indoorTrip.back = false; }
        S.x = k1; hold();
      };
      if (up) {
        await bikeStandStep(ctx, lineX(), zed());
        if (!S.post) await seat(1);
        await raise(1, 'Lifting the bicycle into the stand', 'Twelve kilos, by the bar and the saddle.');
        await across(1); await jaws(1);
      } else {
        await bikeStandStep(ctx, lineX(), zed());
        if (S.jaw) await jaws(0);
        if (S.x) await across(0);
        if (S.up) await raise(0, 'Setting the bicycle down');
        await seat(0); wnTrip.liftH = 0;
      }
      indoorTrip.pose = null;
      // (a step back from it: from here he finds his way)
      const k = hallHere(ctx.site); if (k.x - lineX() < BIKE_STAND.off) await tripWalk([ctx.world(lineX() + BIKE_STAND.off, k.z)], 1.4);
    }
// One step of a job on it, both hands on a point of it (metres in its own frame), he beside it on its right
async function bikeStandWork(ctx, p, title, ms, speech = null, anim = null, d = BIKE_STAND.him) {
      const m = bikeStandMid();
      await bikeStandStep(ctx, m.x, m.z - p[0] * 1.6, d);
      await garageStep(ctx, Object.assign(() => bikeStandPoint(...p), { still: true }), title, ms, anim, speech);
    }
// A wheel out, its tire changed in his hands a step back from the stand, and in again
async function bikeStandWheel(ctx, name, title) {
      const m = bikeStandMid(), hub = name === 'wheel_F' ? 0.531 : -0.531, node = () => { let w = null; bikeStandMesh().traverse(o => { if (o.name === 'vglb:' + name) w = o; }); return w; };
      await bikeStandWork(ctx, [hub, 0.346, 0.07], `${title} wheel: axle open, brake clear`, 1600, null, null, BIKE_STAND.wheel);
      const w = node(), got = w && await garageTake(w, w, ctx, { step: 3, way: new THREE.Vector3(0.25, -0.15, 0) });
      if (got) { wnTrip.wheelOff = w.name; hallVehicleParts(bikeStandMesh()); await tripWalk([ctx.world(m.x + BIKE_STAND.wheel + 0.8, hallHere(ctx.site).z)], 1.2); }
      await machineStep({ ...ctx, work: () => {} }, `${title} tire: levers under the bead, old one off, new one on`, jobMinutesMs(4), null, 'Two levers, the old tire and tube off, the new tube in with a breath of air, the bead over by thumb.');
      if (got) {
        await tripWalk([ctx.world(m.x + BIKE_STAND.wheel, hallHere(ctx.site).z)], 1.2);
        await garageSetDown(node(), ctx, { step: 3, way: new THREE.Vector3(0.25, -0.15, 0) });
        wnTrip.wheelOff = null; hallVehicleParts(bikeStandMesh());
      }
      await bikeStandWork(ctx, [hub, 0.346, 0.07], `${title} axle tight, 50 psi, spun: true`, 2200, null, k => { const q = node(); if (q && k > 0.4) q.rotation.z = -(k - 0.4) * 20; }, BIKE_STAND.wheel);
    }
function bikeStandStops(v, service, at, nitrile) {
      const g = bikeStandGround(), m = bikeStandMid(), side = { x: m.x + BIKE_STAND.off, z: m.z }, by = { x: g.x + BIKE_STAND.off, z: g.z };
      at('bikestand', by, async ctx => { useWorkshopSupply('gloves', 1, 'Garage work'); await bikeStandTo(true); machineSkill('bikestand', 2); return indoorTrip.active; });
      if (service === 'tires') at('bikestand', side, async ctx => {
        useWorkshopSupply('tires', 1, 'Tire change'); await nitrile(ctx, side);
        await bikeStandWheel(ctx, 'wheel_F', 'Front'); await bikeStandWheel(ctx, 'wheel_R', 'Rear');
        machineSkill('bikestand', 4); return indoorTrip.active;
      });
      if (service === 'brakes') at('bikestand', side, async ctx => {
        useWorkshopSupply('brakeCleaner', 1, 'Brakes'); useWorkshopSupply('brakePads', 1, 'Brakes'); await nitrile(ctx, side, 'Brake dust and brake cleaner: gloves on.');
        await bikeStandWork(ctx, [0.50, 0.42, 0.06], 'Front brake: disc cleaned, new pads in', jobMinutesMs(4), 'Pads out by their pin, the disc wiped with brake cleaner, new pads in, pistons pushed back.');
        await bikeStandWork(ctx, [-0.48, 0.42, 0.07], 'Rear brake: disc cleaned, new pads in', jobMinutesMs(4));
        await bikeStandWork(ctx, [0.42, 0.92, 0.24], 'Pumping the brake levers', 1800, 'Firm. Nothing rubs.');
        machineSkill('bikestand', 4); return indoorTrip.active;
      });
      if (service === 'body') at('hallmig', side, async ctx => {
        const u = ctx.model.userData, p = [0.24, 0.66, 0.03];
        useWorkshopSupply('migWire', 1, 'Frame repair'); useWorkshopSupply('shieldGas', 1, 'Frame repair');
        const hood = await faceGearOn(ctx, 'hood', null, 'My helmet first, then the torch.'); await gloveFor(ctx, 'weld');
        const T = await garageMigTake(ctx); if (hood || T) { ctx.say('Back to the cracked frame', 'The gun in my hand, its lead behind me.'); await ctx.walk(side.x, side.z); } if (hood) { faceGear.dark = true; await faceGearDown(true); }
        const mid = bikeStandMid(); await bikeStandStep(ctx, mid.x, mid.z - p[0] * 1.6, BIKE_STAND.him + GARAGE_MIG.fwd);
        await garageMigWeld(ctx, T, Object.assign(() => bikeStandPoint(...p), { still: true }), 'MIG welding the cracked frame', 4500, () => {
          if (u.tip) wsGlowSet(u.tip, Math.random());
          if (typeof wsSpray === 'function') wsSpray(ctx.model, garageLocal(ctx.model, garageMigTip(T) || bikeStandPoint(...p)), { color: 0xffb74d, rate: 3, speed: 1.2, up: 0.9, size: 0.012, floor: 0.02, life: 0.45, max: 36 });
        }, hood ? 'Helmet down. A nice stack of dimes.' : 'A nice stack of dimes.');
        if (hood) await faceGearDown(false); await garageMigBack(ctx, T); await gloveDone(ctx);
        if (hood) await faceGearOff(ctx);
        if (u.tip) wsGlowSet(u.tip, 0);
        if (typeof wsClearSpray === 'function') wsClearSpray(ctx.model);
        machineSkill('hallmig', 4); return true;
      });
      at('bikestand', side, async ctx => { await bikeStandTo(false); await nitrileOff(ctx); return true; });
    }
// An older build's job on a car's lift: the bicycle beside the stand, the job from its first step
function bikeStandMigrate(v, jobs) {
      const g = bikeStandGround(), p = hallToWorld(g.x, g.z); if (Math.hypot(v.x - p.x, v.z - p.z) < 1) return;
      Object.assign(v, { x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10, rotY: Math.PI / 2 });
      jobs.forEach(c => { if (Number.isFinite(c.stopIdx)) { c.stopIdx = 0; c.stopKey = 'bikestand'; } if (Number.isFinite(c.at)) c.at = 0; });
    }
// (only until its file is there: the post, the arm and the foot)
function bikeStandDrawn() {
      const g = new THREE.Group(); mmBox(g, 0.98, 0.02, 0.98, 'dark', 0.23, 0.01, 0); mmBox(g, 0.09, 1.9, 0.09, 'blue', 0, 0.95, 0); mmBox(g, 0.7, 0.07, 0.07, 'steel', 0.4, BIKE_STAND.clampY, 0);
      return mmFinish(g, 'bikestand', { w: 1.5, d: 0.98 });
    }
