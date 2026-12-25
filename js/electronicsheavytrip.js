// Kelo-bot-1 — js/electronicsheavytrip.js
// Loaded after electronicsheavy.js. The whole way of a heavy machine of floor 2's line (oven, placer, DEK) from where the carrier sets it down (HVY_DOWN)
// to its place, Kelo with a toe jack, two pairs of skates and an electric tug: jacked up and on to the skates, on to the freight elevator with the tug,
// up, by hand along floor 2, off the skates at its place, and everything back to the kit's place on floor 1.
//
// In the save: state.workshop.line.kit = { jack, l, r, tug }, each { f, x, z, h } (missing: at its place, HVY_HOME): f 1, 2 or 'lift' (on the platform), 'under'
// (a pair under the machine), 'tug' (the jack on the tug's lid); h, the way its handle points; q, how far a pair's bar is drawn out. And
// line[key].m = { f, x, z, ry, l, r }, l and r 'feet' or 'pads'. Written at the end of every step, so a reload goes on from there.
// (no deck column, at z -5.9 and -2.4, in line with a handle; the pallet truck stands between the pairs and the tug, in line with the lane, js/electronicsroll.js; the jack's lever to the wall)
const HVY_HOME = { l: { f: 1, x: -6.75, z: -3.5, h: Math.PI / 2 }, r: { f: 1, x: -6.75, z: -4.33, h: Math.PI / 2 }, tug: { f: 1, x: -6.9, z: -6.3, h: Math.PI / 2 }, jack: { f: 1, x: -6.9, z: -2.35, h: -Math.PI / 2 } };
const HVY_KIT = ['jack', 'l', 'r', 'tug'];
// up: where on the platform the tug leaves it; by: he alone at it, [side, units off its middle, up to where along lineWay] (.claude/handoffs/fix-factory-line6/line-push.cjs
// for him alone; from the platform he starts behind it); wait: how far before the front the pairs stand until they go in (m); out: how far they come out at its place;
// room: how the jack comes in there (m), put: where he stands to set it down, [outward, to the front] of it
const HVY_TRIP = {
  reflow: { up: { x: 5.54, z: 4.41, ry: 0 }, leg: 1, by: [['back', -1.1, 1.45], ['right', -0.6, 2.2], ['left', 0, 5]], wait: 2.9, out: 3.3, gate: true,
    room: { l: { far: 0.25, put: [0.62, 0], upright: 0.65 }, r: { far: 0.55, inward: 0.3, put: [-0.30, 0.52] } } },
  // (the ESD bench stands 0.9 m before its right half: the right pair goes 0.24 m to the left under it, turns and comes out past the bench's corner, he
  // spare by .claude/handoffs/fix-factory-line12/slant.cjs. The right side first: with the left one down on its feet the pads would not clear it there)
  pnp: { up: { x: 5.86, z: 3.93, ry: 0 }, leg: 0, by: [['front', 0, 3], ['front', 0, 6]], wait: 2.9, out: 2.2,
    room: { l: { far: 0.5, put: [0.62, 0], upright: 0.98 }, r: { far: 0.7, put: [-0.30, 0.52], upright: 0.98,
      slant: [[0.12, 0, -0.06], [0.09, 0.03, -0.17], [0.10, 0.14, -0.21], [0.10, 0.96, -0.21], [0.08, 1.12, -0.21], [0.02, 1.20, -0.31], [-0.06, 1.28, -0.31], [-0.08, 1.60, -0.31], [-0.45, 2.20, -0.55], [-1.20, 3.20, -0.64]] } } },
  // (off the platform before him from its right side, then from its front)
  paste: { up: { x: 5.86, z: 3.93, ry: 0 }, leg: 0, by: [['back', -1.33, 1.379], ['right', -0.88, 2.2], ['front', 0, 4]], wait: 2.9, out: 2.6, room: { l: { upright: 0.98 }, r: { upright: 0.98 } } }
};
// On floor 1 there is room on both sides; the lever up when the jack is out, so that he walks past it
const HVY_ROOM1 = { l: { upright: 0.98 }, r: { upright: 0.98 } };
function hvyRoom(key, f) { return f === 2 ? HVY_TRIP[key].room || {} : HVY_ROOM1; }
// Where the pairs lie on the platform when they came in from floor 2 by its west gate, their bars to the gate; and where they turn before it
const HVY_STOW = { l: { x: 6.2, z: 3.45, h: -Math.PI / 2 }, r: { x: 6.2, z: 4.1, h: -Math.PI / 2 }, from: 1.1 };
const HT = { hold: 0.26, hip: 0.31, hipBack: -0.04, tug: 0.415, hook: 0.44, wheel: 0.15, face: 0.42, lid: 0.425, lidZ: -0.10, upright: -0.98, pace: 1.1, drag: 1.3, carry: 0.74, ahead: 0.36 };
const HVY_ASIDE = { f: 'lift', x: 7.05, z: 5.3, h: Math.PI };
// Floor 1's clear ways between the kit's place and the elevator: the lane z -5.2, between the robot cell (its gas bottles to z -4.6) and the deck column at z -5.9,
// then west of the swarf bin (x 2.3 to 2.9, z -4.9 to -4.3) or north of it. A pair home: poses [x, z, the way its bar points]. Swept against
// what is drawn there by .claude/handoffs/fix-line-delivery/ways1.cjs, against the machines' boxes by tests/line-floor1.test.js
const HVY_WAYS = {
  fetch: { l: [[-4.15, -4.6], [-3.5, -5.38], [-2.5, -5.75], [1.3, -5.75], [1.6, -4.3]], r: [[-4.1, -4.95], [-3.5, -5.38], [-2.5, -5.75], [1.3, -5.75], [1.6, -4.3]] }, tug: [[-5.4, -6.3], [-4.5, -5.2, 39.3], [0.5, -5.2, 90], [1.8, -6.5], [1.8, -9.6]], aside: { x: 3.3, z: -6.8 },
  home: { lane: -5.9, l: [[0.6, -5.9, 90], [-0.6, -5.2, 90], [-3.1, -5.2, 90], [-3.1, -5.2, 115], [-6.75, -3.5, 115]], r: [[0.6, -5.9, 90], [-0.6, -5.2, 90], [-3.3, -5.2, 90], [-3.3, -5.2, 120], [-4.81, -4.33, 120], [-4.81, -4.33, 90]],
    tug: [[5.6, -5.6], [0.3, -5.6]], in: [[-0.3, -5.2], [-4.5, -5.2], [-5.4, -6.3]] }
};
let hvyRt = null, hvyHook = null, hvyHeld = {}, hvyActs = false, hvyRides = false;
if (typeof keloEveryFrame === 'function') keloEveryFrame(now => { if (hvyHook) hvyHook(); if (hvyRt) hvyDoor(now); });
// Door 4 stays up while the tug is in it, or he is near it with the tug (his own way ends outside, so it came down, and the tug stood in the shut curtain)
function hvyInDoor(x, z, with_) { const d = WS_WING.doors.shop, a = Math.abs(z + WORKSHOP_SITE.d / 2); return Math.abs(x - d.x) < d.w / 2 + 0.4 && (with_ ? a < 3.2 && z < -6.2 : a < 0.95); }
function hvyDoor(now) {
      const t = hvyRt.tug, p = t && t.parent === wsGroup ? t.position : null;
      if (!p || !hvyInDoor(p.x, p.z, hvyHeld.tug) || Math.abs(p.y - WS_F1) > 0.5) return;
      const d = hvyRt.door || (hvyRt.door = wsDoorFind('Workshop door 4')); if (d) d.seenAt = now;
    }

function hvyKey() { return LINE_ORDER.find(k => HVY[k] && ['hangar', 'lift', 'up'].includes(lineStep(k))) || null; }
function hvyKitAt(n) { const l = lineRecord(), k = l && l.kit && l.kit[n]; return k || HVY_HOME[n]; }
function hvyKitOut() { const l = lineRecord(); return Boolean(l && l.kit && HVY_KIT.some(n => l.kit[n])); }
function hvyKitSet(n, at) { const l = lineRecord(); if (!l) return; l.kit = l.kit || {}; if (at) l.kit[n] = at; else delete l.kit[n]; savePersistentBrainState(); }
function hvyMachine(key) { const l = lineRecord(), r = l && l[key]; return (r && r.m) || { f: 1, ...HVY_DOWN, l: 'feet', r: 'feet' }; }
function hvyMachineSet(key, m) { lineRecord()[key].m = { ...hvyMachine(key), ...m }; savePersistentBrainState(); }
function hvyPending() { const key = hvyKey(); return key ? (HVY_TRIP[key] ? { key, heavy: true } : null) : hvyKitOut() ? { key: null, heavy: true } : null; }
function hvyOnPlatform() { const k = hvyKey(); return Boolean((k && hvyMachine(k).f === 'lift') || (hvyKitOut() && HVY_KIT.some(n => hvyKitAt(n).f === 'lift'))); }
// The carrier has been: only while nobody is in there and nothing stands in that place
function hvyDelivered(key) {
      if (lineBusy || forkliftBusy || (typeof indoorTrip !== 'undefined' && indoorTrip.active) || hvyKey()) return false;
      if (Math.hypot(state.botPos.x - WORKSHOP_SITE.x - HVY_DOWN.x, state.botPos.z - WORKSHOP_SITE.z - HVY_DOWN.z) < 25) return false;
      const s = smtSize(key), P = HVY_DOWN;
      if (wsObstacles(1).some(o => Math.abs(o.x - P.x) < s.w / 2 + (o.r || 0) && Math.abs(o.z - P.z) < s.d / 2 + (o.r || 0))) return false;
      if (!lineAdvance(key, 'hangar')) return false;
      hvyMachineSet(key, {});
      hvyShow();
      return true;
    }

// --- Where everything stands ---------------------------------------------------------------------------------
function hvyDir(h) { return { x: Math.sin(h), z: Math.cos(h) }; }
function hvyLiftUp() { return typeof workshopTrip !== 'undefined' && workshopTrip.liftY || 0; }
function hvyY(f) { return f === 2 ? wsFloorY(2) : WS_F1 + (f === 'lift' ? hvyLiftUp() : 0); }
function hvyParent(o, x, y, z, f) { const g = !hvyActs && f === 2 ? wsFloor2 : (!hvyActs || hvyRides) && f === 'lift' && wsLift ? wsLift : wsGroup; g.add(o); if (g === wsGroup) o.position.set(x, y, z); else o.position.set(x - (g === wsLift ? wsLift.position.x : 0), y - hvyY(f), z - (g === wsLift ? wsLift.position.z : 0)); }
function hvyPairPose(o, p, f, tip = 0) {
      const P = o.userData.parts;
      hvyParent(o, p.x, hvyY(f), p.z, f); o.rotation.set(0, p.h + Math.PI / 2, 0); o.visible = true;
      if (P.pair_reach) P.pair_reach.position.x = P.pair_reach.userData.home.x - (p.q || 0);
      if (P.pair_rod) P.pair_rod.rotation.z = -(Math.PI / 2 + (HV.tip - Math.PI / 2) * tip);
    }
function hvyTugPose(o, p, f) { hvyParent(o, p.x, hvyY(f), p.z, f); o.rotation.set(0, p.h, 0); }
function hvyJackLever(o, yaw, pitch) { const L = o.userData.parts.jack_lever; if (L) { L.rotation.order = 'YXZ'; L.rotation.set(pitch, yaw, 0); } }
function hvyJackPose(o, p, tug) {
      if (p.f === 'tug') { const d = hvyDir(tug.h), k = HT.lidZ * WSH_U; hvyParent(o, tug.x + d.x * k, hvyY(tug.f) + HT.lid * WSH_U, tug.z + d.z * k, tug.f); o.rotation.set(0, tug.h, 0); hvyJackLever(o, 0, HT.upright); }
      else { hvyParent(o, p.x, hvyY(p.f), p.z, p.f); o.rotation.set(0, p.h, 0); hvyJackLever(o, p.yaw || 0, p.yaw ? -(p.up || HV.low0) : HT.upright); }
    }
function hvyDrop() { if (!hvyRt) return; [hvyRt.machine, hvyRt.jack, hvyRt.tug, hvyRt.pairs.l, hvyRt.pairs.r].forEach(o => o && o.parent && o.parent.remove(o)); hvyRt = null; }
// Everything as the save says. One set of things, kept: what he has worked with is what stands there afterwards
function hvyShow() {
      if (!lineRecord() || !wsGroup || !wsFloor2) return;
      const key = hvyKey();
      if (!hvyRt) {
        // (after a reload the platform is down, and all that was on it stands on it as it was pushed on)
        if (key && hvyMachine(key).f === 'lift') { const m = lineRecord()[key].m; Object.assign(m, HVY_TRIP[key].up); delete m.s; if (lineRecord().kit) lineRecord().kit.tug = { f: 'lift', ...hvyTugAt(key, m) }; }
        hvyRt = { kit: true, key: null, machine: null, jackAt: null, toe: HV.low, on: { l: 'feet', r: 'feet' }, at: { ...HVY_DOWN }, y: WS_F1, floor: 1, jack: moverPart('toejack'), tug: moverPart('tug'), pairs: { l: moverPart('skatepair'), r: moverPart('skatepair') } };
        const rec = wshGlb('machine-mover'); if (rec.promise) rec.promise.then(() => { if (!hvyActs) hvyShow(); });
      }
      const rt = hvyRt;
      if (rt.key !== key) { if (rt.machine && rt.machine.parent) rt.machine.parent.remove(rt.machine); rt.machine = key ? smtBareModel(key) : null; if (rt.machine) rt.machine.rotation.order = 'YXZ'; rt.key = key; }
      if (key) {
        const m = hvyMachine(key);
        rt.at = { x: m.x, z: m.z, ry: m.ry }; rt.on = { l: m.l, r: m.r }; rt.floor = m.f; rt.jackAt = null; rt.toe = HV.low; rt.y = hvyY(m.f);
        wsGroup.add(rt.machine); hvySet(rt);
        const q = rt.machine.position; hvyParent(rt.machine, q.x, q.y, q.z, m.f);
      }
      const tug = hvyKitAt('tug'); hvyTugPose(rt.tug, tug, tug.f);
      ['l', 'r'].forEach(s => { const p = hvyKitAt(s); if (p.f === 'under' && key) { const q = hvySite(rt.at, (s === 'l' ? -1 : 1) * HVY[key].under, 0); hvyPairPose(rt.pairs[s], { ...q, h: rt.at.ry, q: HVY[key].reach }, rt.floor); } else hvyPairPose(rt.pairs[s], p, p.f); });
      hvyJackPose(rt.jack, hvyKitAt('jack'), tug);
      const w = Object.values(rt.pairs).concat(rt.jack, rt.tug, rt.machine || []); w.forEach(o => { o.userData.solidWith = w.filter(q => q !== o); });
    }
if (typeof buildWorkshop3D === 'function') {
  const baseBuildHvy = buildWorkshop3D;
  buildWorkshop3D = function (...a) {
    const r = baseBuildHvy(...a);
    try { if (lineRecord() && !hvyActs) { hvyDrop(); hvyShow(); } } catch (e) { console.warn('heavy machine', e); }
    return r;
  };
}
// Whatever stands on the platform hangs on it while it moves, whoever calls it (at rest too, but while he works with it)
if (typeof wsUpdateLift === 'function') {
  const baseLiftHvy = wsUpdateLift;
  wsUpdateLift = function (...a) { const r = baseLiftHvy.apply(this, a); if (hvyActs && hvyRt && !Object.keys(hvyHeld).length && hvyOnPlatform()) { hvyRides = true; try { hvyShow(); } finally { hvyRides = false; } } return r; };
}
// He and the forklift go round them
function hvyCircles(floor) {
      const out = [], key = hvyKey(), up = hvyLiftUp(), lf = Math.abs(up) < 0.05 ? 1 : Math.abs(up - (wsFloorY(2) - WS_F1)) < 0.05 ? 2 : 0;
      const on = f => (f === 'lift' ? lf : f) === floor, put = (x, z, r, f, what) => out.push({ x, z, r, lift: f === 'lift', contents: true, what });
      if (key && !hvyHeld.machine && !(hvyOn && hvyOn.key === key)) {
        const m = hvyMachine(key), s = smtSize(key), u = WSH_U, w = s.w / 2 / u - 0.2, d = s.d / 2 / u - 0.2;
        if (on(m.f)) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const p = hvySite(m, w * i / 2, d * j / 2); put(p.x, p.z, 0.2 * u, m.f, `the ${lineName(key)}`); }
      }
      HVY_KIT.forEach(n => {
        const p = hvyKitAt(n);
        if (hvyHeld[n] || !on(p.f)) return;
        const d = hvyDir(p.h), row = n === 'tug' ? [-0.3, 0.05] : n === 'jack' ? [0] : [-0.45, 0, 0.45, 0.62 + (p.q || 0)], r = n === 'tug' ? 0.40 : n === 'jack' ? 0.17 : 0.18;
        if (n === 'jack' && p.yaw && !(p.up > 0.9)) { const v = hvyDir(p.h + p.yaw); (p.up ? [0.35] : [0.35, 0.6, 0.85]).forEach(k => put(p.x + v.x * k * WSH_U, p.z + v.z * k * WSH_U, 0.05 * WSH_U, p.f, "the toe jack's lever")); }
        row.forEach(k => put(p.x + d.x * k * WSH_U, p.z + d.z * k * WSH_U, r * WSH_U, p.f, n === 'tug' ? 'the tug' : n === 'jack' ? 'the toe jack' : 'the skates'));
      });
      return out;
    }
if (typeof wsObstacles === 'function') {
  const baseObstaclesHvyTrip = wsObstacles;
  wsObstacles = function (floor) { const out = baseObstaclesHvyTrip(floor); return lineRecord() && (hvyKey() || hvyRt) ? out.concat(hvyCircles(floor)) : out; };
}

// --- Rolling, pushing, pulling -----------------------------------------------------------------------------------
function hvyHere() { return { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z }; }
function hvyTurnBy(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
async function hvyFace(ctx, to) { const from = indoorTrip.rotY, d = hvyTurnBy(from, to); await ctx.animate(Math.abs(d) * 350 + 60, k => { indoorTrip.rotY = from + d * k; }); }
// How far the grip is from the thing's middle, and where he stands at it
function hvyGrip(n, p) { return (n === 'tug' ? HT.tug : 0.575 + (p.q || 0) + HV.rod * Math.cos(HV.tip)) * WSH_U; }
function hvyHe(n, p) { const d = hvyDir(p.h), k = hvyGrip(n, p) + HT.hold * WSH_U; return { x: p.x + d.x * k, z: p.z + d.z * k, face: p.h + Math.PI }; }
function hvyMarks(n) { const o = n === 'tug' ? hvyRt.tug : hvyRt.pairs[n], M = o.userData.marks; return { o, l: n === 'tug' ? M.tug_l : M.pair_l, r: n === 'tug' ? M.tug_r : M.pair_r }; }
function hvyBoth(n) { const m = hvyMarks(n), a = new THREE.Vector3(), b = new THREE.Vector3(); return () => { m.o.updateMatrixWorld(true); m.l.getWorldPosition(a); m.r.getWorldPosition(b); return wshPair(a, b); }; }
// (behind him one hand has it, the one it is behind)
function hvyBehind(n) { const m = hvyMarks(n), a = new THREE.Vector3(), b = new THREE.Vector3(); return () => { m.o.updateMatrixWorld(true); m.l.getWorldPosition(a); m.r.getWorldPosition(b); const k = keloGroup.position; return { l: null, r: Math.hypot(a.x - k.x, a.z - k.z) < Math.hypot(b.x - k.x, b.z - k.z) ? a : b }; }; }
function hvyPut(n, p, f, tip) { if (n === 'tug') { hvyTugPose(hvyRt.tug, p, f); if (hvyKitAt('jack').f === 'tug') hvyJackPose(hvyRt.jack, { f: 'tug' }, { ...p, f }); } else hvyPairPose(hvyRt.pairs[n], p, f, tip); }
// Along poses, whatever it is where his feet have got to: he(p) = { x, z, face }, set(p)
async function hvyRoll(ctx, poses, he, set, onPose = null, pace = HT.pace) {
      const H = poses.map(he), mix = (p, q, u) => { const o = { ...q }; for (const k of ['x', 'z', 'h', 'ry', 's']) if (typeof p[k] === 'number') o[k] = p[k] + (q[k] - p[k]) * u; return o; };
      let was = 0, now = poses[0];
      const S = wsGroup.position, y = wsFloorY(workshopTrip.floor);
      indoorTrip.faceFn = () => {
        const path = indoorTrip.path;
        if (path) {
          const i = Math.max(1, Math.min(poses.length - 1, poses.length - path.length)), a = H[i - 1], b = H[i], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, f = hvyDir(a.face);
          now = mix(poses[i - 1], poses[i], Math.max(0, Math.min(1, 1 - Math.hypot(b.x - indoorTrip.pos.x + S.x, b.z - indoorTrip.pos.z + S.z) / d)));
          indoorTrip.back = (b.x - a.x) * f.x + (b.z - a.z) * f.z < -1e-3;
          if (onPose && i - 1 > was) onPose(poses[was = i - 1]);
          set(now);
        }
        return he(now).face;
      };
      try { await tripWalk(H.slice(1).map(p => siteToWorld(ctx.site, p.x, p.z, y)), pace); set(poses[poses.length - 1]); } finally { indoorTrip.faceFn = null; indoorTrip.back = false; }
      return poses[poses.length - 1];
    }
function hvyTurns(way) { const out = [way[0]]; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = { ...way[i], h: way[i - 1].h + hvyTurnBy(way[i - 1].h, way[i].h) }; way[i] = b; const n = Math.max(1, Math.ceil(Math.abs(b.h - a.h) / 0.1)); for (let j = 1; j <= n; j++) out.push({ ...b, x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n, h: a.h + (b.h - a.h) * j / n }); } return out; }
// He takes a pair by its bar where it stands, pulls it after him at his hip through `via`, goes round to behind its bar and pushes it to `to`
async function hvyTow(ctx, n, via, to) {
      const p = { ...hvyKitAt(n) }, q1 = to.q === undefined ? p.q || 0 : to.q;
      let f = p.f;
      p.q = p.q || 0;
      const at = hvyHe(n, p);
      await ctx.walk(at.x, at.z); await hvyFace(ctx, at.face);
      hvyHeld[n] = true;
      let free = wshHands(hvyBoth(n));
      const show = (k = 1) => hvyPut(n, p, f, k);
      try {
        await tripPause(600);
        await ctx.animate(900, k => show(hvyEase(k)));
        // (the bar slides out of its tube as he steps back with it)
        if (q1 > p.q) { const q0 = p.q; await hvyRoll(ctx, [{ ...p, s: 0 }, { ...p, q: q1, s: 1 }], v => hvyHe(n, { ...p, q: q0 + (q1 - q0) * v.s }), v => { p.q = q0 + (q1 - q0) * v.s; show(); }, null, 0.6); p.q = q1; }
        // (the bar stays as it is tipped; he goes round to its end and has it at his right hip all the way: behind his back his arm does not reach it)
        const len = hvyGrip(n, p), sd = HT.hip * WSH_U, bk = HT.hipBack * WSH_U;
        free();
        const g0 = hvyDir(p.h), hip = { x: p.x + g0.x * (len + bk) + g0.z * sd, z: p.z + g0.z * (len + bk) - g0.x * sd };
        // (wide round the crossbar's end, no nearer to the wall and the other pair than he can go)
        const wide = n === 'r' ? 0.1 : 0.15;
        await tripWalk([[0.55, wide], [0, wide], [0, 0]].map(([a, b]) => siteToWorld(ctx.site, hip.x + g0.x * a + g0.z * b, hip.z + g0.z * a - g0.x * b, wsFloorY(workshopTrip.floor))), 0.8);
        await hvyFace(ctx, p.h);
        free = wshHands(hvyBehind(n)); await tripPause(600);
        const B = { x: p.x, z: p.z };
        hvyHook = () => {
          const e = hvyHere(), g = hvyDir(keloGroup.rotation.y), G = { x: e.x - g.x * bk - g.z * sd, z: e.z - g.z * bk + g.x * sd }, dx = G.x - B.x, dz = G.z - B.z, d = Math.hypot(dx, dz) || 1;
          B.x = p.x = G.x - dx / d * len; B.z = p.z = G.z - dz / d * len; p.h = Math.atan2(dx, dz);
          show();
        };
        // (the way as it is written: the planner keeps the platform's open north end for shut and led him round by its west gate)
        await tripWalk(via.map(([x, z]) => siteToWorld(ctx.site, x, z, wsFloorY(workshopTrip.floor))), HT.drag);
        hvyHook(); hvyHook = null;
        free();
        // round to behind its bar, facing it
        const g1 = hvyDir(p.h), e1 = hvyHe(n, p), out = hvyHere();
        await tripWalk([siteToWorld(ctx.site, out.x + g1.x * 0.45, out.z + g1.z * 0.45, wsFloorY(workshopTrip.floor)), siteToWorld(ctx.site, e1.x, e1.z, wsFloorY(workshopTrip.floor))], 0.8);
        await hvyFace(ctx, p.h + Math.PI);
        free = wshHands(hvyBoth(n)); await tripPause(600);
        f = to.f;
        const end = { ...to, q: p.q, h: p.h + hvyTurnBy(p.h, to.h) }, v0 = { ...p };
        await hvyRoll(ctx, [v0, end], v => hvyHe(n, v), v => { Object.assign(p, v); show(); }, null, 0.9);
        await ctx.animate(900, k => show(1 - hvyEase(k)));
        hvyKitSet(n, { f: to.f, x: to.x, z: to.z, h: to.h, q: p.q });
      } finally { hvyHook = null; free(); hvyHeld = {}; }
    }
// A pair home from the platform, before him all the way: out at its north end, turned there, west to its place, the bar in
// (from where it lies with its bar to the west gate he turns it round clear of the platform's side rail: straight for the way out he came 16 cm into it, and brushed the bar)
function hvyPairHome(n, from = null) { const H = HVY_HOME[n], W = HVY_WAYS.home, x = 5.0, D = Math.PI / 180, lies = from && from.z > 3 && Math.abs(hvyTurnBy(from.h, HVY_STOW[n].h)) < 0.1; return [...(lies ? [{ x: 6.45, z: 1.6, h: -60 * D }, { x: 5.9, z: -1.2, h: -20 * D }] : []), { x, z: W.lane, h: 0 }, { x: x - 0.1, z: W.lane, h: H.h }, ...W[n].map(([px, z, d]) => ({ x: px, z, h: d * Math.PI / 180 })), { x: H.x, z: H.z, h: H.h }]; }
async function hvyPushPair(ctx, n) { await hvyPushAlong(ctx, n, hvyPairHome(n, hvyKitAt(n)), 1, null); }
// From floor 2 on to the platform
async function hvyStowPair(ctx, n) { const S = HVY_STOW[n]; await hvyPushAlong(ctx, n, [{ x: HVY_STOW.from, z: S.z, h: S.h }, S], 2, { f: 'lift', ...S }); }
// He takes it by its bar where it stands, goes along poses with it, the bar in at the end
async function hvyPushAlong(ctx, n, to, f, save) {
      const k = hvyKitAt(n), p = { x: k.x, z: k.z, h: k.h, q: k.q || 0 }, at = hvyHe(n, p), way = hvyTurns([{ ...p }, ...to.map(q => ({ ...q }))]);
      const show = (t = 1) => hvyPut(n, p, f, t);
      await ctx.walk(at.x, at.z); await hvyFace(ctx, at.face);
      hvyHeld[n] = true; const free = wshHands(hvyBoth(n));
      try {
        await tripPause(600); await ctx.animate(900, t => show(hvyEase(t)));
        await hvyRoll(ctx, way, v => hvyHe(n, { ...v, q: p.q }), v => { Object.assign(p, { x: v.x, z: v.z, h: v.h }); show(); }, null, 0.9);
        const q0 = p.q, e = { ...p }; await hvyRoll(ctx, [{ ...e, s: 0 }, { ...e, s: 1 }], v => hvyHe(n, { ...e, q: q0 * (1 - v.s) }), v => { p.q = q0 * (1 - v.s); show(); }, null, 0.6);
        await ctx.animate(900, t => show(1 - hvyEase(t)));
        hvyKitSet(n, save);
      } finally { free(); hvyHeld = {}; }
    }

// The toe jack, 22.7 kg, in both hands by its handle: from where it stands to `to`, set down there with its lever as it is wanted
async function hvyJackCarry(ctx, to, stand) {
      const o = hvyRt.jack, u = WSH_U, from = hvyKitAt('jack'), tug = hvyKitAt('tug'), P = new THREE.Vector3(), G = new THREE.Vector3(0, 0.232 * u, 0.036 * u), up = new THREE.Vector3(0, 1, 0);
      const grip = (pos, ry) => pos.clone().add(G.clone().applyAxisAngle(up, ry));
      const where = p => { if (p.f !== 'tug') return { pos: new THREE.Vector3(p.x, hvyY(p.f), p.z), ry: p.h, yaw: p.yaw || 0, pitch: p.yaw ? -(p.up || HV.low0) : HT.upright };
        const T = hvyKitAt('tug'), d = hvyDir(T.h), k = HT.lidZ * u; return { pos: new THREE.Vector3(T.x + d.x * k, hvyY(T.f) + HT.lid * u, T.z + d.z * k), ry: T.h, yaw: 0, pitch: HT.upright }; };
      // beside the tug, on the side where there is room; before the jack elsewhere
      const besideTug = T => { const d = hvyDir(T.h), k = HT.lidZ * u, side = T.x > 6.5 ? -1 : 1, s = Math.abs(d.z) > 0.5 ? { x: side, z: 0 } : { x: 0, z: 1 }; return { x: T.x + d.x * k + s.x * 0.74 * u, z: T.z + d.z * k + s.z * 0.74 * u }; };
      const a = where(from), A = grip(a.pos, a.ry), sa = from.f === 'tug' ? besideTug(tug) : from.at || { x: from.x + 0.60 * u, z: from.z };
      const put = (g, ry, yaw, pitch) => { hvyParent(o, 0, 0, 0, 1); P.copy(G).applyAxisAngle(up, ry); o.position.copy(g).sub(P); o.rotation.set(0, ry, 0); hvyJackLever(o, yaw, pitch); };
      const inHands = () => { const e = hvyHere(), d = hvyDir(keloGroup.rotation.y); return { g: new THREE.Vector3(e.x + d.x * HT.ahead * u, wsFloorY(workshopTrip.floor) + HT.carry * u, e.z + d.z * HT.ahead * u), ry: keloGroup.rotation.y }; };
      const l = new THREE.Vector3(), r = new THREE.Vector3(), hands = () => { o.updateMatrixWorld(true); l.set(-0.03, 0.232, 0.036).multiplyScalar(u).applyMatrix4(o.matrixWorld); r.set(0.03, 0.232, 0.036).multiplyScalar(u).applyMatrix4(o.matrixWorld); return wshPair(l, r); };
      // (down on his knees and leaning in, as js/projects.js has him at a stack on the floor)
      // (as far as what he has in his hands is down: up before the jack he had it 36 cm from his hands)
      let deep = 1; const bend = (v, k = 1) => { deep = v; indoorTrip.pose = () => { keloSquat(indoorTrip.crouch); if (keloBody) keloBody.rotation.x = 0.7 * Math.min(1, indoorTrip.crouch / deep); }; indoorTrip.crouchTarget = v * k; }, low = p => (p.f === 'tug' ? 0.5 : 0.95);
      await ctx.walk(sa.x, sa.z); await hvyFace(ctx, Math.atan2(A.x - hvyHere().x, A.z - hvyHere().z));
      bend(low(from)); await tripPause(700);
      const free = wshHands(hands);
      hvyHeld.jack = true;
      try {
        await tripPause(700);
        const c = inHands(), t = hvyTurnBy(a.ry, c.ry);
        await ctx.animate(1500, k => { const e = hvyEase(k); bend(low(from), 1 - e); put(A.clone().lerp(c.g, e), a.ry + t * e, a.yaw * (1 - e), a.pitch + (HT.upright - a.pitch) * e); });
        hvyHook = () => { const q = inHands(); put(q.g, q.ry, 0, HT.upright); };
        const b = where(to), Bg = grip(b.pos, b.ry), sb = to.f === 'tug' ? besideTug(tug) : stand;
        await ctx.walk(sb.x, sb.z); await hvyFace(ctx, Math.atan2(Bg.x - hvyHere().x, Bg.z - hvyHere().z));
        hvyHook = null;
        const e0 = inHands(), t1 = hvyTurnBy(e0.ry, b.ry);
        await ctx.animate(1700, k => { const e = hvyEase(k); bend(low(to), e); put(e0.g.clone().lerp(Bg, e), e0.ry + t1 * e, b.yaw * e, HT.upright + (b.pitch - HT.upright) * e); });
        const h = HVY_HOME.jack;
        hvyKitSet('jack', to.home ? null : to.f === 'tug' ? { f: 'tug' } : { f: to.f, x: b.pos.x, z: b.pos.z, h: b.ry, yaw: b.yaw, up: to.up || 0, at: { ...stand } }); void h;
      } finally { hvyHook = null; free(); hvyHeld = {}; indoorTrip.crouchTarget = 0; }
      await tripPause(500); ctx.idle();
    }
// The jack before side s of the machine as it stands, ready for hvySide
async function hvyJackTo(ctx, key, s) {
      const m = hvyMachine(key), Q = hvyRoom(key, m.f)[s] || {}, k = s === 'l' ? -1 : 1, far = Q.far === undefined ? HV.far : Q.far, w = smtSize(key).w / 2 / WSH_U, p = hvySite(m, k * (w + HV.face), HVY[key].jack + far), out = Q.put || [-0.30, 0.52];
      const h = m.ry + k * Math.PI / 2, st = hvySite(m, k * (w + HV.face + out[0]), HVY[key].jack + far + out[1]), is = hvyKitAt('jack');
      if (is.f === m.f && Math.hypot(is.x - p.x, is.z - p.z) < 0.05) return;
      await hvyJackCarry(ctx, { f: m.f, x: p.x, z: p.z, h, yaw: -k * Math.PI / 2, up: Q.upright || 0 }, st);
    }
async function hvyOneSide(ctx, key, s, into) {
      const T = HVY_TRIP[key], rt = hvyRt, m = hvyMachine(key), up = m.f === 2;
      rt.room = hvyRoom(key, m.f); rt.out = up ? T.out : T.wait; rt.floor = workshopTrip.floor; rt.y = hvyY(m.f); rt.jackSide = s;
      rt.outAt = null; hvyOn = rt; hvyHeld = { [s]: true, jack: true };
      try {
        await hvySide(ctx, rt, s, into);
        const p = rt.pairs[s].position, h = rt.outAt ? rt.outAt.h : m.ry;
        lineRecord().kit = lineRecord().kit || {};
        lineRecord().kit[s] = into ? { f: 'under' } : { f: up && T.gate ? 'lift' : m.f, x: p.x, z: p.z, h, q: HVY[key].reach };
        const j = rt.jack.position, k = s === 'l' ? -1 : 1, Q = (rt.room && rt.room[s]) || {}, out = Q.put || [-0.30, 0.52], w = smtSize(key).w / 2 / WSH_U, far = Q.far === undefined ? HV.far : Q.far;
        lineRecord().kit.jack = { f: m.f, x: j.x, z: j.z, h: m.ry + k * Math.PI / 2, yaw: -k * Math.PI / 2, up: Q.upright || 0, at: hvySite(m, k * (w + HV.face + out[0]), HVY[key].jack + far + out[1]) };
        hvyMachineSet(key, { [s]: into ? 'pads' : 'feet' });
      } finally { hvyOn = null; hvyHeld = {}; rt.floor = m.f; hvyShow(); }
    }
// The tug at its back, him behind the tiller
function hvyTugAt(key, m) { const d = smtSize(key).d / 2 + HT.hook * WSH_U, b = hvySite(m, 0, -d / WSH_U); return { x: b.x, z: b.z, h: m.ry + Math.PI }; }
function hvyCarryAll(key, p, tug) {
      const rt = hvyRt; rt.at = { x: p.x, z: p.z, ry: p.ry }; rt.y = hvyY(rt.floor); hvySet(rt);
      ['l', 'r'].forEach(s => { const q = hvySite(rt.at, (s === 'l' ? -1 : 1) * HVY[key].under, 0); hvyPairPose(rt.pairs[s], { ...q, h: p.ry, q: HVY[key].reach }, rt.floor); });
      if (tug) hvyPut('tug', hvyTugAt(key, p), rt.floor);
    }
async function hvyLiftTo(ctx, to) {
      if (to > 1) { await wsBuildUpperAhead(to); workshopShowFloor(to, true); }
      // (all that stands on the platform hangs on it for the ride, as the pallet truck does: js/electronicsroll.js lineTrip)
      await wsRideLift(to, [y => { indoorTrip.pos.y = y; }]);
      workshopTrip.floor = to; ctx.floor = to;
      hvyShow();
      await tripPause(1000);
    }
// By hand along floor 2, from where it stands
async function hvyByHand(ctx, key) {
      const T = HVY_TRIP[key], way = lineWay(key), m = hvyMachine(key);
      let s = m.s === undefined ? T.leg : m.s;
      hvyRt.floor = 2;
      for (const push of T.by) {
        const to = push[2];
        if (s >= to - 1e-6) continue;
        // (where it turns he goes round with it, in small steps)
        const poses = [{ ...lineAt(key, s), s }], till = Math.min(to, way.length - 1);
        for (let i = s; i < till - 1e-6;) { const j = Math.min(till, Math.floor(i + 1e-6) + 1), n = Math.max(1, Math.ceil(Math.abs(lineAt(key, j).ry - lineAt(key, i).ry) / 0.1)); for (let k = 1; k <= n; k++) poses.push({ ...lineAt(key, i + (j - i) * k / n), s: i + (j - i) * k / n }); i = j; }
        const he = p => { const q = linePushSpot(key, p, ['he', ...push], HT.face * WSH_U); return { x: q.x, z: q.z, face: q.ry + Math.PI }; }, h0 = he(poses[0]);
        await ctx.walk(h0.x, h0.z); await hvyFace(ctx, h0.face);
        const a = new THREE.Vector3(), b = new THREE.Vector3(), S = wsGroup.position;
        const free = wshHands(() => { const q = [-0.2, 0.2].map(k => linePushSpot(key, hvyRt.at, ['he', push[0], push[1] + k * WSH_U], 0.02)), y = S.y + wsFloorY(2) + 1.02 * WSH_U; a.set(S.x + q[0].x, y, S.z + q[0].z); b.set(S.x + q[1].x, y, S.z + q[1].z); return wshPair(a, b); });
        hvyHeld = { machine: true, l: true, r: true };
        try { await tripPause(700); await hvyRoll(ctx, poses, he, p => hvyCarryAll(key, p, false), null, 0.7); } finally { free(); hvyHeld = {}; }
        s = to; const e = lineAt(key, Math.min(s, way.length - 1));
        // (off the platform it is on floor 2 for good; before that a reload has it on the platform, down on floor 1)
        const sz = smtSize(key), across = Math.abs(Math.cos(e.ry)) * sz.w / 2 + Math.abs(Math.sin(e.ry)) * sz.d / 2, off = e.x + across < WS_LIFT.x - WS_LIFT.w / 2 || e.z < WS_LIFT.z - WS_LIFT.d / 2;
        hvyMachineSet(key, { f: off ? 2 : 'lift', x: e.x, z: e.z, ry: e.ry, s });
        if (off) lineAdvance(key, 'up');
        hvyShow();
      }
    }

// --- One thing after the other, from where the save has got to ----------------------------------------------------------
async function hvyNextStep(ctx) {
      const key = hvyKey(), name = key ? lineName(key) : '', K = hvyKitAt;
      const L = async () => { if (Math.abs(hvyLiftUp() - (wsFloorY(2) - WS_F1)) > 0.02) { ctx.stop.stand = await wsCallLift(ctx.site, hvyHere()); hvyShow(); } };
      if (key) {
        const T = HVY_TRIP[key], m = hvyMachine(key), way = lineWay(key), low = m.f === 1;
        if (low) {
          const s = m.l !== 'pads' ? 'l' : m.r !== 'pads' ? 'r' : null;
          if (s) {
            const p = hvySite(m, (s === 'l' ? -1 : 1) * HVY[key].under, T.wait);
            if (K(s).f !== 1 || Math.hypot(K(s).x - p.x, K(s).z - p.z) > 0.05) { ctx.say(`Fetching the skates for the ${name}`, `The ${name} weighs ${LINE_MACHINES[key].kg.toLocaleString('en-US')} kg. It goes on skates.`); await hvyTow(ctx, s, [...HVY_WAYS.fetch[s], [1.8, -3.4], [Math.min(p.x + 1.1, 7.0), -3.5], [Math.min(p.x + 1.3, 7.2), -2.8], [Math.min(p.x + 0.5, 7.0), -0.6], [p.x, 3.4]], { f: 1, ...p, h: 0, q: HVY[key].reach }); return true; }
            if (K('jack').f !== 1 || Math.hypot(K('jack').x - m.x, K('jack').z - m.z) > 4 || true) { ctx.say(`Bringing the toe jack to the ${name}`); await hvyJackTo(ctx, key, s); }
            ctx.say(`Jacking the ${name} up, the skates in under it`); await hvyOneSide(ctx, key, s, true);
            return true;
          }
          const t = hvyTugAt(key, m);
          if (Math.hypot(K('tug').x - t.x, K('tug').z - t.z) > 0.05) {
            if (K('jack').f !== 'tug' && !K('jack').side) { ctx.say('Putting the toe jack aside'); const A = HVY_WAYS.aside, at = { x: A.x, z: A.z + 0.60 * WSH_U }; await hvyJackCarry(ctx, { f: 1, ...A, h: Math.PI }, at); hvyKitSet('jack', { ...K('jack'), side: true, at }); return true; }
            ctx.say(`Fetching the electric tug for the ${name}`); await hvyPushTug(ctx, hvyTugWay(K('tug'), [...HVY_WAYS.tug, [t.x, -9.6], [t.x, t.z]], t.h)); return true;
          }
          if (K('jack').f !== 'tug') { ctx.say("Putting the toe jack on the tug's lid"); await hvyJackCarry(ctx, { f: 'tug' }); return true; }
          ctx.say(`Pushing the ${name} on to the freight elevator with the tug`, 'Slowly. It rolls straight in.');
          const he = p => hvyHe('tug', hvyTugAt(key, p)), h0 = he(m);
          await ctx.walk(h0.x, h0.z); await hvyFace(ctx, h0.face);
          const free = wshHands(hvyBoth('tug')); hvyRt.floor = 1; hvyHeld = { machine: true, l: true, r: true, tug: true, jack: true };
          try { await tripPause(700); await hvyRoll(ctx, [{ x: m.x, z: m.z, ry: m.ry }, { ...T.up }], he, p => hvyCarryAll(key, p, true), null, 0.8); } finally { free(); hvyHeld = {}; }
          lineRecord().kit.tug = { f: 'lift', ...hvyTugAt(key, T.up) };
          hvyMachineSet(key, { f: 'lift', ...T.up }); lineAdvance(key, 'lift');
          return true;
        }
        if (m.f === 'lift' || m.s < way.length - 1) {
          if (workshopTrip.floor === 1) { const h = hvyHe('tug', K('tug')); await ctx.walk(h.x, h.z); await hvyFace(ctx, h.face); ctx.say(`Freight elevator: up to floor 2 with the ${name}`); await hvyLiftTo(ctx, 2); return true; }
          const t = K('tug');
          if (m.f === 'lift' && t.x < 7 && Math.abs(t.z - hvyTugAt(key, m).z) < 0.3) { ctx.say('Taking the tug off it'); await hvyPushTug(ctx, [{ ...t }, { ...t, z: t.z - 1.55 }]); return true; }
          ctx.say(`Pushing the ${name} to its place by hand`, 'On skates it rolls with a good push. The tug has no room here.'); await hvyByHand(ctx, key); return true;
        }
        // at its place: the tug aside, the gate open, the jack, the pairs out, right side first
        if (workshopTrip.floor === 1) { await ctx.walk(5.0, 5.7); ctx.say('Freight elevator: up to floor 2'); await hvyLiftTo(ctx, 2); return true; }
        await L();
        if (K('tug').f === 'lift' && K('tug').x < 7) { ctx.say('Parking the tug at the side of the platform'); const t = K('tug'), a = Math.atan2(t.x - HVY_ASIDE.x, t.z - HVY_ASIDE.z); await hvyPushTug(ctx, hvyTurns([{ ...t }, { ...t, h: a }, { ...HVY_ASIDE, h: a }, { ...HVY_ASIDE }])); return true; }
        const s = m.r === 'pads' ? 'r' : m.l === 'pads' ? 'l' : null;
        if (s) {
          if (T.gate) await liftNorthGateSlide(2, 1);
          ctx.say(`Bringing the toe jack to the ${name}`); await hvyJackTo(ctx, key, s);
          ctx.say(`Letting the ${name} down in its place, the skates out`); await hvyOneSide(ctx, key, s, false);
          return true;
        }
        // floor 2's own model of it in the same place, from now on
        lineAdvance(key, 'placed'); delete lineRecord()[key].m; savePersistentBrainState();
        if (!wsModels[key]) wsBuildModel(WORKSHOP_MACHINES[key]);
        hvyShow();
        ctx.say(`The ${name} stands in its place`, `${lineWhat(key)}: in its place on floor 2, connected.`);
        state.diaryEntries.unshift({ time: 'At the Workshop', location: 'his Workshop', mood: '🏭 A heavy machine in its place', vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, my ${name} stands in its place on floor 2, ${LINE_MACHINES[key].kg.toLocaleString('en-US')} kg of it. Up on skates with the toe jack, on to the freight elevator with the tug, and the last part by hand.` });
        return true;
      }
      // the kit home
      if (!hvyKitOut()) return false;
      if (workshopTrip.floor === 1 && HVY_KIT.some(n => K(n).f === 2)) { await ctx.walk(5.0, 5.7); ctx.say('Freight elevator: up to floor 2'); await hvyLiftTo(ctx, 2); return true; }
      if (HVY_KIT.some(n => K(n).f === 2 || (K(n).f === 'lift' && workshopTrip.floor === 2))) {
        await L();
        if (K('jack').f === 2) { ctx.say("Putting the toe jack on the tug's lid"); await hvyJackCarry(ctx, { f: 'tug' }); return true; }
        for (const n of ['r', 'l']) if (K(n).f === 2) { ctx.say('Pushing the skates back on to the freight elevator'); await hvyStowPair(ctx, n); return true; }
        await ctx.walk(5.5, 5.6);
        await liftNorthGateSlide(2, 0);
        ctx.say('Freight elevator: down to floor 1 with the skates and the tug'); await hvyLiftTo(ctx, 1);
        ['l', 'r', 'tug'].forEach(n => { if (K(n).f === 'lift') lineRecord().kit[n].f = 1; }); savePersistentBrainState(); hvyShow();
        return true;
      }
      ctx.say('Taking the skates, the tug and the toe jack back to their place');
      ['l', 'r', 'tug'].forEach(n => { if (K(n).f === 'lift') lineRecord().kit[n].f = 1; });
      if (lineRecord().kit.tug && !lineRecord().kit.l && !lineRecord().kit.r) {
        // (turned round on the platform, then before him all the way)
        // (the jack off its lid where there is room beside it: at its place he stood in the pallet truck's forks for it)
        const H = HVY_HOME.tug, t = K('tug'), W = HVY_WAYS.home.tug, E = W[W.length - 1];
        if (Math.hypot(t.x - E[0], t.z - E[1]) > 0.1) {
          const m = { ...t, x: 6.2, z: 3.8 }, a = hvyTurns([{ ...t }, m, { ...m, h: t.h - hvyTurnBy(0, t.h) }]);
          await hvyPushTug(ctx, a.concat(hvyTugWay(a[a.length - 1], W, H.h).slice(1))); return true;
        }
        if (K('jack').f === 'tug') { const J = HVY_HOME.jack; await hvyJackCarry(ctx, { ...J, home: true }, { x: J.x + 0.60 * WSH_U, z: J.z }); hvyKitSet('jack', { ...J, at: { x: J.x + 0.60 * WSH_U, z: J.z } }); return true; }
        await hvyPushTug(ctx, hvyTugWay(t, [...HVY_WAYS.home.in, [H.x, H.z]], H.h)); hvyKitSet('tug', null); hvyKitSet('jack', null); return true;
      }
      for (const n of ['l', 'r']) if (lineRecord().kit[n]) { await hvyPushPair(ctx, n); return true; }
      if (K('jack').f !== 1 || lineRecord().kit.jack) { const H = HVY_HOME.jack; await hvyJackCarry(ctx, { ...H, home: true }, { x: H.x + 0.60 * WSH_U, z: H.z }); }
      return true;
    }
// The tug's way through points: straight on hook first, or back the way he stands (or as a point's third says, degrees), a turn on the spot between
function hvyTugWay(p, pts, h) {
      const way = [{ x: p.x, z: p.z, h: p.h }];
      for (const [x, z, d] of pts) {
        const a = way[way.length - 1], go = Math.atan2(x - a.x, z - a.z), t = d !== undefined ? d * Math.PI / 180 : Math.abs(hvyTurnBy(a.h, go)) < 0.15 ? a.h : go + Math.PI;
        if (Math.abs(hvyTurnBy(a.h, t)) > 0.01) way.push({ x: a.x, z: a.z, h: t });
        way.push({ x, z, h: t });
      }
      const e = way[way.length - 1]; if (Math.abs(hvyTurnBy(e.h, h)) > 0.001) way.push({ x: e.x, z: e.z, h });
      return hvyTurns(way);
    }
// The tug before him along poses, saved at the end
async function hvyPushTug(ctx, poses) {
      const h0 = hvyHe('tug', poses[0]), f = poses[0].f;
      await ctx.walk(h0.x, h0.z); await hvyFace(ctx, h0.face);
      const free = wshHands(hvyBoth('tug')); hvyHeld = { tug: true, jack: hvyKitAt('jack').f === 'tug' };
      try { await tripPause(600); const e = await hvyRoll(ctx, poses, p => hvyHe('tug', p), p => hvyPut('tug', p, f), null, 0.9); hvyKitSet('tug', { f, x: e.x, z: e.z, h: e.h }); } finally { free(); hvyHeld = {}; }
    }
async function hvyBringIn(key) {
      let done = false;
      await wshGlb('machine-mover').promise;
      // (what stands on the platform goes up with him from floor 1: at floor 2's call button the pallet truck is in his way)
      const down = hvyOnPlatform() && hvyLiftUp() < 0.02, up = !down && (key ? hvyMachine(key).f === 2 : HVY_KIT.some(n => hvyKitAt(n).f === 2));
      await goIntoWorkshop({ title: key ? `Bringing the ${lineName(key)} to floor 2` : 'Putting the skates and the tug away', stops: [{ floor: up ? 2 : 1, stand: null, act: async ctx => {
        hvyActs = true; hvyShow();
        try { for (let n = 0; n < 40 && hvyPending(); n++) { if (!(await hvyNextStep(ctx))) break; hvyShow(); } done = !hvyPending(); }
        finally { hvyActs = false; hvyHook = null; hvyOn = null; hvyHeld = {}; hvyShow(); ctx.stop.stand = Object.assign(ctx.stop.stand || {}, hvyHere()); }
        return done;
      } }] });
      return done;
    }
