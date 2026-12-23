// Kelo-bot-1 — js/electronicsroll.js
// Loaded after electronicsmove.js. Floor 2's three small machines (AOI, mill, laser: 95 to 160 kg) go up on a hand pallet truck:
// they stand on their feet 162 mm and more off the floor, so its forks (85 mm at their lowest, 205 at their highest) go in under them from
// the front, and lift them 9 mm. Behind them, at the deck's edge, there is no room for him with a toe jack and skates.
// Model: assets/models/workshop/machine-mover.glb (tools/blender/workshop/machine_mover.py), metres.
// NOT SWITCHED ON: nothing calls lineRollIn yet but its test and the live check (scripts/live-line-roll.cjs).
const MV = { axle: 0.645 * WSH_U, gap: 0.02 * WSH_U, stand: 0.826 * WSH_U, stroke: 0.12, under: 0.196 - 0.085, pace: 1.1 };
// The way of each with it: [x, z of its rollers, the way he looks (degrees)], local; straight along its forks or a turn about its rollers.
// Worked out with 3 cm to spare against everything that stands there (.claude/handoffs/fix-factory-line7/line-roll.cjs)
const LINE_ROLL = {
  aoi: [[4.62, 4.48, 270], [1.02, 4.48, 270], [1.02, 4.48, 225], [-0.18, 3.28, 225], [-0.18, 3.28, 180], [-0.18, 1.38, 180], [-0.18, 1.38, 225], [-2.68, -1.12, 225], [-2.68, -1.12, 270], [-2.88, -1.12, 270]],
  pcbmill: [[4.58, 4.454, 270], [1.08, 4.454, 270], [1.08, 4.454, 225], [-3.02, 0.354, 225], [-3.02, 0.354, 270], [-3.52, 0.354, 270]],
  laser: [[4.624, 4.426, 270], [1.024, 4.426, 270], [1.024, 4.426, 225], [-1.576, 1.826, 225], [-1.576, 1.826, 270], [-3.576, 1.826, 270]]
};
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
function lineRig(key, floor = 1) {
      const rig = { key, truck: moverPart('pallettruck'), machine: WORKSHOP_MACHINES[key].model(), at: lineRollWay(key)[0], up: 0, y: 0, on: true };
      wsGroup.add(rig.truck, rig.machine);
      rig.truck.userData.solidWith = [rig.machine];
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
async function lineRigGo(rig, poses, site, y) {
      const he = poses.map(p => lineRollAt(rig.key, p).he), P = new THREE.Vector3(), S = wsGroup.position;
      const follow = () => {
        const path = indoorTrip.path;
        if (!path) return;
        const i = Math.max(1, Math.min(poses.length - 1, poses.length - path.length)), a = he[i - 1], b = he[i], d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        const u = Math.max(0, Math.min(1, 1 - Math.hypot(b.x - (indoorTrip.pos.x - S.x), b.z - (indoorTrip.pos.z - S.z)) / d)), p = poses[i - 1], q = poses[i], f = mvF(p.h);
        indoorTrip.back = (b.x - a.x) * f.x + (b.z - a.z) * f.z < -1e-3;
        lineRigSet(rig, { x: p.x + (q.x - p.x) * u, z: p.z + (q.z - p.z) * u, h: p.h + (q.h - p.h) * u });
      };
      indoorTrip.faceFn = () => { follow(); return rig.at.h; };
      try { await tripWalk(he.slice(1).map(p => siteToWorld(site, p.x, p.z, y)), MV.pace); lineRigSet(rig, poses[poses.length - 1]); } finally { indoorTrip.faceFn = null; indoorTrip.back = false; }
    }
// The machine and the truck stand on the platform: he takes the tiller, pumps it up, rides up with it, rolls it to its place, lets it
// down and draws the forks out. stop.stand moves with him, so his way out starts where he is. True: it stands in its place.
async function lineRollIn(ctx, rig) {
      const { key } = rig, def = WORKSHOP_MACHINES[key], name = def.short || def.name, site = ctx.site, way = lineRollPoses(lineRollWay(key));
      const put = () => Object.assign(ctx.stop.stand, { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z });
      const free = wshHands(lineRigHands(rig));
      indoorTrip.into = rig.truck;
      try {
        indoorTrip.rotY = rig.at.h;
        ctx.say(`Pumping the pallet truck up under the ${name}`, `The ${name} goes up to floor 2 on the pallet truck.`);
        await tripPause(500);
        await lineRigPump(rig, 1);
        await wsBuildUpperAhead(2);
        workshopShowFloor(2, true);
        ctx.say(`Freight elevator: up to floor 2 with the ${name}`);
        await wsRideLift(2, [y => { indoorTrip.pos.y = y; rig.y = y - wsGroup.position.y; lineRigSet(rig); }]);
        workshopTrip.floor = 2;
        await tripPause(1000);
        ctx.say(`Rolling the ${name} to its place on floor 2`);
        const y = wsFloorY(2);
        await lineRigGo(rig, way, site, y);
        ctx.say(`Letting the ${name} down in its place`);
        await lineRigPump(rig, 0);
        rig.on = false;
        // (floor 2's own model of it in the same place, from now on)
        if (!wsModels[key]) wsBuildModel(def);
        if (wsModels[key]) { wsGroup.remove(rig.machine); rig.machine = null; rig.truck.userData.solidWith = [wsModels[key]]; }
        ctx.say(`Drawing the pallet truck out from under the ${name}`);
        const e = way[way.length - 1], f = mvF(e.h);
        await lineRigGo(rig, [e, { x: e.x - f.x * 1.5, z: e.z - f.z * 1.5, h: e.h }], site, y);
        put();
        return true;
      } finally { free(); indoorTrip.into = null; put(); }
    }
