// Kelo-bot-1 — js/electronicsheavy.js
// Loaded after electronicscrate.js. Floor 2's three heavy machines (oven 1,300 kg, placer 1,700, DEK 800) on and off machinery skates, as riggers do it.
// He never has to get behind one (there is 0.5 m behind the placer): the toe jack goes in at the middle of a side with its lever toward the front, he
// pumps it from in front of the corner, and the skates, two on a tie bar, roll in and out from the front between the feet. First the left side, then the right.
// The machines stand 90 mm off the floor on feet at their corners, a skate's pad is 110 mm high: on skates a machine is 20 mm higher and its feet are clear.
// Models: assets/models/workshop/machine-mover.glb (tools/blender/workshop/machine_mover.py: toejack, skatepair), metres.
// (the oven's pairs run 0.33 m from its middle: at its place they come out through the elevator's north gate, 1.5 m wide)
// The trip round it, from the carrier's set-down (HVY_DOWN) to its place, is js/electronicsheavytrip.js.
//
// Metres, in the machine's own frame (x to its right, z to its front): up, how high the toe goes where it is not HV.up; foot, its feet's middles from the middle; under, how far in the pairs run; jack, how
// far forward of the side's middle the toe goes, so that its lever ends at the front; reach, how far the tie bar is drawn out, so that the rod's hinge is 2 cm before
// the front. Measured in the GLBs, tests/line-heavy.test.js measures them again
const HVY = {
  reflow: { up: 0.132, foot: 0.88, under: 0.33, jack: 0.10, reach: 0.145 },
  pnp: { foot: 0.625, under: 0.37, jack: 0.30, reach: 0.350 },
  paste: { foot: 0.91, under: 0.58, jack: 0.15, reach: 0.195 }
};
// feet: how high they hold its underside; pad: a skate; up: how high the toe lifts the edge; low: the toe at its lowest; far: the pair's middle, rolled out, from
// its place; swing: how far outside the toe's middle the lever turns, aside, how far in from it he stands (a wall 0.47 m
// beside the oven), and low0, how far up it is held at rest; rod and tip: the pull rod's length, and how it stands (radians) with him at it: upright, 1.0 m high, before the front while the machine rides
const HV = { feet: 0.090, pad: 0.110, up: 0.125, low: 0.027, far: 0.80, rod: 0.93, tip: 1.1, face: 0.055, swing: 0.125, aside: 0.22, low0: 0.30, pull: 0.90, strokes: 7, pace: 0.8 };
function hvySite(at, x, z) { const c = Math.cos(at.ry), s = Math.sin(at.ry), u = WSH_U; return { x: at.x + (x * c + z * s) * u, z: at.z + (z * c - x * s) * u }; }

// Where the carrier sets it down: between door 4 and the elevator, its front to the elevator, one floor level all the way onto the platform; the tug has
// its room behind it through door 4 (local, wsGroup's space)
const HVY_DOWN = { x: 5.6, z: -5.6, ry: 0 };
// How a machine sits on what holds it: each side { x, y }, the underside's height there. Its middle's height over standing on its feet, and its roll
function hvySits(l, r) { const k = (r.y - l.y) / (r.x - l.x); return { y: l.y - k * l.x - HV.feet, roll: Math.atan(k) }; }
// What holds a side: 'feet', 'pads', or a number, the toe's height under its edge
function hvyRest(key, side, on) {
      const H = HVY[key], s = side === 'l' ? -1 : 1, w = smtSize(key).w / 2 / WSH_U;
      if (on === 'feet') return { x: s * H.foot, y: HV.feet };
      if (on === 'pads') return { x: s * H.under, y: HV.pad };
      return { x: s * w, y: on };
    }
// The toe holds it only once it is higher than what is under that side anyway
function hvyPose(rig) {
      const side = s => {
        const rest = hvyRest(rig.key, s, rig.on[s]), other = hvyRest(rig.key, s === 'l' ? 'r' : 'l', rig.on[s === 'l' ? 'r' : 'l']);
        if (rig.jackAt !== s) return rest;
        const edge = hvyRest(rig.key, s, rig.toe), at = other.y + (rest.y - other.y) * (edge.x - other.x) / (rest.x - other.x);
        return rig.toe > at ? edge : rest;
      };
      return hvySits(side('l'), side('r'));
    }

// rig = { key, at: { x, z, ry } its middle, on: { l, r } 'feet' or 'pads', jackAt, toe, machine, jack, pairs: { l, r } }, all in wsGroup's space
function hvyRig(key, at, on, floor = 1) {
      const rig = { key, at, on: { ...on }, jackAt: null, toe: HV.low, y: wsFloorY(floor), machine: smtBareModel(key), jack: moverPart('toejack'), pairs: { l: moverPart('skatepair'), r: moverPart('skatepair') } };
      rig.machine.rotation.order = 'YXZ';
      [rig.machine, rig.jack, rig.pairs.l, rig.pairs.r].forEach(o => wsGroup.add(o));
      ['l', 'r'].forEach(s => { rig.pairs[s].visible = on[s] === 'pads'; hvyPairSet(rig, s, 0); hvyRodSet(rig, s, 0); });
      rig.jack.visible = false;
      hvySet(rig);
      hvyOn = rig; rig.floor = floor;
      return rig;
    }
let hvyOn = null;
function hvyRigDrop(rig) { if (hvyOn === rig) hvyOn = null; [rig.machine, rig.jack, rig.pairs.l, rig.pairs.r].forEach(o => o.parent && o.parent.remove(o)); }
function hvySet(rig) {
      const p = hvyPose(rig);
      rig.machine.position.set(rig.at.x, rig.y + p.y * WSH_U, rig.at.z);
      rig.machine.rotation.set(0, rig.at.ry, p.roll);
      const T = rig.jack.userData.parts.jack_toe;
      if (T) T.position.y = T.userData.home.y + rig.toe - HV.low;
    }
// The jack at a side: out, how far forward of its place it still is (m). The toe looks at the machine, the lever is swung round to the front
function hvyJackSet(rig, s, out) {
      const k = s === 'l' ? -1 : 1, w = smtSize(rig.key).w / 2 / WSH_U, p = hvySite(rig.at, k * (w + HV.face), HVY[rig.key].jack + out), L = rig.jack.userData.parts.jack_lever;
      rig.jack.visible = true; rig.jackSide = s;
      rig.jack.position.set(p.x, rig.y, p.z); rig.jack.rotation.y = rig.at.ry + k * Math.PI / 2;
      if (L) { L.rotation.order = 'YXZ'; L.rotation.y = -k * Math.PI / 2; }
    }
// A pair at its side: out, how far forward of its place under the machine (m); its rod's end looks to the front
function hvyPairSet(rig, s, out) {
      const p = hvySite(rig.at, (s === 'l' ? -1 : 1) * HVY[rig.key].under, out), o = rig.pairs[s];
      o.position.set(p.x, rig.y, p.z); o.rotation.y = rig.at.ry + Math.PI / 2;
    }
// The pull rod: 0 upright, 1 tipped to him
function hvyRodSet(rig, s, k) {
      const o = rig.pairs[s], Q = o.userData.parts.pair_reach, R = o.userData.parts.pair_rod;
      if (Q) Q.position.x = Q.userData.home.x - HVY[rig.key].reach;
      if (R) R.rotation.z = -(Math.PI / 2 + (HV.tip - Math.PI / 2) * k);
    }
function hvyRodHands(o) {
      const l = new THREE.Vector3(), r = new THREE.Vector3(), M = o.userData.marks;
      return () => { if (!M.pair_l) return null; o.updateMatrixWorld(true); M.pair_l.getWorldPosition(l); M.pair_r.getWorldPosition(r); return wshPair(l, r); };
    }
function hvyLeverHands(rig) {
      const v = new THREE.Vector3(), M = rig.jack.userData.marks;
      // (the hand on its side of him: across his body the other one stopped 27 cm short)
      return () => { if (!M.lever_grip) return null; rig.jack.updateMatrixWorld(true); M.lever_grip.getWorldPosition(v); return rig.jackSide === 'r' ? { l: v, r: null } : { l: null, r: v }; };
    }
// Drawn `d` metres out the lever stands up, all the way in it is low: so it is where only a little room lies before the machine (room.upright: its angle then, 0.98 straight up)
const hvyLeverAt = (Q, d) => HV.low0 + (Q.upright ? (Q.upright - HV.low0) * Math.max(0, Math.min(1, d / (Q.far === undefined ? HV.far : Q.far))) : 0);
function hvyLever(rig, a) { const L = rig.jack.userData.parts.jack_lever; if (L) L.rotation.x = -a; }

// Where he stands (m, the machine's frame): at the lever, and at the rod's end with the pair `out`
const HVY_HE = {
  // (0.36 m behind the grip, wherever the lever's angle has it)
  lever: (key, s, out, a = HV.low0) => { const w = smtSize(key).w / 2 / WSH_U; return { x: (s === 'l' ? -1 : 1) * (w + HV.face + HV.swing - HV.aside), z: HVY[key].jack + out + 0.36 + 0.736 * Math.cos(a) - 0.446 * Math.sin(a) }; },
  rod: (key, s, out) => ({ x: (s === 'l' ? -1 : 1) * (HVY[key].under - 0.12), z: out + 0.575 + HVY[key].reach + HV.rod * Math.cos(HV.tip) + 0.26 })
};
// He walks straight from a to b (m, the machine's frame) looking at its back, `fn(u)` moves what he has in his hands with his feet. go: how far that
// goes (m) where it is farther than he does: he is as long about it as it takes (the jack with its lever upright came 0.8 u in two frames, his feet had 5 cm to go)
async function hvyGo(ctx, rig, a, b, fn, go = 0) {
      const A = hvySite(rig.at, a.x, a.z), B = hvySite(rig.at, b.x, b.z), d = Math.hypot(B.x - A.x, B.z - A.z) || 1, S = wsGroup.position, h = rig.at.ry + Math.PI, slow = Math.min(1, d / (go * WSH_U || d));
      if (slow < 1 && d < 0.25) {
        const x = indoorTrip.pos.x, z = indoorTrip.pos.z;
        await ctx.animate(go * WSH_U / HV.pace * 1000, k => { indoorTrip.pos.x = x + (S.x + B.x - x) * k; indoorTrip.pos.z = z + (S.z + B.z - z) * k; fn(k); });
        return;
      }
      indoorTrip.faceFn = () => { fn(Math.max(0, Math.min(1, 1 - Math.hypot(B.x - (indoorTrip.pos.x - S.x), B.z - (indoorTrip.pos.z - S.z)) / d))); return h; };
      indoorTrip.back = b.z > a.z;
      try { await tripWalk([siteToWorld(ctx.site, B.x, B.z, wsFloorY(workshopTrip.floor))], HV.pace * slow); fn(1); } finally { indoorTrip.faceFn = null; indoorTrip.back = false; }
    }
async function hvyStand(ctx, rig, p) {
      const q = hvySite(rig.at, p.x, p.z); await ctx.walk(q.x, q.z);
      const from = indoorTrip.rotY, d = Math.atan2(Math.sin(rig.at.ry + Math.PI - from), Math.cos(rig.at.ry + Math.PI - from));
      await ctx.animate(Math.abs(d) * 350 + 60, k => { indoorTrip.rotY = from + d * k; });
    }
const hvyEase = k => k * k * (3 - 2 * k);
// One side of it: up on the jack, the pair in under it (or out), down again, the jack drawn out. The jack stands before the side's gap, HV.far forward
async function hvySide(ctx, rig, s, into) {
      const H = HVY_HE, o = rig.pairs[s], Q = (rig.room && rig.room[s]) || {}, far = Q.far === undefined ? HV.far : Q.far, out = rig.out || HV.far + HV.pull, kit = Boolean(rig.kit);
      const lever = d => { const p = H.lever(rig.key, s, d, hvyLeverAt(Q, d)); if (d > 0 && Q.inward) p.x -= (s === 'l' ? -1 : 1) * Q.inward; return p; };
      const jackAt = d => { hvyJackSet(rig, s, d); hvyLever(rig, hvyLeverAt(Q, d)); };
      if (!kit || Q.upright) jackAt(far); else hvyJackSet(rig, s, far);
      await hvyStand(ctx, rig, lever(far));
      let free = wshHands(hvyLeverHands(rig));
      await tripPause(700);
      await hvyGo(ctx, rig, lever(far), lever(0), u => jackAt(far * (1 - u)), far);
      rig.jackAt = s;
      const pump = (to, ms) => { const from = rig.toe; return ctx.animate(ms, k => { const n = HV.strokes, i = Math.min(n - 1, Math.floor(k * n)), u = k * n - i; hvyLever(rig, HV.low0 + 0.22 * Math.sin(u * Math.PI)); rig.toe = from + (to - from) * (i + Math.max(0, u * 2 - 1)) / n; hvySet(rig); }); };
      const down = (to, ms) => { const from = rig.toe; return ctx.animate(ms, k => { rig.toe = from + (to - from) * hvyEase(k); hvySet(rig); }); };
      await pump(HVY[rig.key].up || HV.up, 7000);
      free();
      // the pair, by its rod
      if (into) {
        if (!kit) hvyRodSet(rig, s, 1);
        hvyPairSet(rig, s, out); o.visible = true;
        await hvyStand(ctx, rig, H.rod(rig.key, s, out)); free = wshHands(hvyRodHands(o)); await tripPause(700);
        if (kit) await ctx.animate(900, k => hvyRodSet(rig, s, hvyEase(k)));
        await hvyGo(ctx, rig, H.rod(rig.key, s, out), H.rod(rig.key, s, 0), u => hvyPairSet(rig, s, out * (1 - u)));
        await ctx.animate(900, k => hvyRodSet(rig, s, 1 - hvyEase(k)));
      } else if (Q.slant) {
        // (no room straight before it: sideways under the machine as far as its pads are clear, then out on a slant; he has the rod's end all the way)
        const way = hvyTurns([[0, 0, 0], ...Q.slant].map(([x, z, h], i) => ({ ...hvySite(rig.at, i ? x : (s === 'l' ? -1 : 1) * HVY[rig.key].under, z), h: rig.at.ry + h, q: HVY[rig.key].reach }))), he = p => hvyHe(s, p), h0 = he(way[0]);
        await ctx.walk(h0.x, h0.z); await hvyFace(ctx, h0.face); free = wshHands(hvyRodHands(o)); await tripPause(700); await ctx.animate(900, k => hvyRodSet(rig, s, hvyEase(k)));
        const e = await hvyRoll(ctx, way, he, p => hvyPairPose(o, p, rig.floor, 1), null, 0.6);
        await ctx.animate(900, k => hvyPairPose(o, e, rig.floor, 1 - hvyEase(k)));
        rig.outAt = e;
      } else {
        await hvyStand(ctx, rig, H.rod(rig.key, s, 0)); free = wshHands(hvyRodHands(o)); await tripPause(700); await ctx.animate(900, k => hvyRodSet(rig, s, hvyEase(k)));
        await hvyGo(ctx, rig, H.rod(rig.key, s, 0), H.rod(rig.key, s, out), u => hvyPairSet(rig, s, out * u));
        if (kit) await ctx.animate(900, k => hvyRodSet(rig, s, 1 - hvyEase(k)));
      }
      free();
      rig.on[s] = into ? 'pads' : 'feet';
      await hvyStand(ctx, rig, lever(0));
      free = wshHands(hvyLeverHands(rig));
      await tripPause(700);
      await down(HV.low, 2500);
      rig.jackAt = null; hvySet(rig);
      await hvyGo(ctx, rig, lever(0), lever(far), u => jackAt(far * u), far);
      free();
      return true;
    }
// He walks round it while it is worked on
if (typeof wsObstacles === 'function') {
  const baseObstaclesHvy = wsObstacles;
  wsObstacles = function (floor) {
    const out = baseObstaclesHvy(floor);
    if (!hvyOn || hvyOn.floor !== floor) return out;
    const s = smtSize(hvyOn.key), u = WSH_U, w = s.w / 2 / u - 0.2, d = s.d / 2 / u - 0.2;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const p = hvySite(hvyOn.at, w * i / 2, d * j / 2); out.push({ x: p.x, z: p.z, r: 0.2 * u, contents: true, what: `the ${lineName(hvyOn.key)}` }); }
    return out;
  };
}
