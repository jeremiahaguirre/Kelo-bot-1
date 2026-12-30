// Kelo-bot-1 — js/farmhaul.js
// Loaded after farm2view.js. Things that come to the farm and leave it, in the world rather than on paper:
// - the livestock hauler: a pickup with a gooseneck stock trailer (js/farm2models.js) that drives in from the
//   end of the farm lane, swings round in the yard south of the barn, backs up to the pen's south gate, opens its
//   rear gate, and the cattle walk off (or up into it), then drives away. It comes for the animals he bought
//   (the order and the haul booking come in the Post Office parcel; the animals come on this) and for the
//   ones he sells. The hens come in crates on the same trailer and he carries the crates to the run.
// - the farm supplies from a Post Office kit: unpacked there, but only on the farm's books once he has
//   hauled them out (in the farm truck if he has one, else on foot), and unloaded at the shed;
// - the deadstock truck: a dead animal lies where it fell until it is collected, which happens while no one
//   is watching that corner of the farm (it is logged), never in view.
// All names start with farmHaul / FARM_HAUL.

// --- The rig and its run ---------------------------------------------------------------------------------------
const farmHaulV = { truck: null, trailer: null, run: null, frame: false, parked: null };
// The rig's legs, in farm-local metres (after the lane from the road, which is in world units):
// in: along the farm lane, up the yard and round in a loop to face south at x 66, pulled forward until straight;
// back: reversed north until the trailer's rear is at the pen's south gate; out: south and away down the lane.
function farmHaulLegs() {
      const lane = farmLanePoints().map(([x, z]) => ({ x, z })), W = (x, d) => farmWorld(x, d), U = FARM_U;
      const loop = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI - i / 10 * Math.PI; loop.push(W(58.6 + Math.cos(a) * 7.4, 22 + Math.sin(a) * 7.4)); }   // (between the hay rake and the drill: 3 m farther west its trailer went over the sprayer's end and the rake)
      // (the yard's turns face the gate, where the lane meets the farm by the yard on the east site. On the west site
      // the gate is at the far south-west corner: from it the rig keeps to the south headland track (3 m in) as far
      // as the field road, never over the crop, and the turns face that way: never to the corner and back, which
      // would turn the rig round on the spot)
      const end = lane[lane.length - 1], far = Boolean(end) && farmLocalOf(end.x, end.z).xm > 44;
      const strip = far ? [W(farmLocalOf(end.x, end.z).xm, 3), W(80, 3)] : [];
      const into = far ? lane.slice(0, -1).concat(strip, [W(74, FARM_GATE_DM), W(55.2, FARM_GATE_DM)])
        : lane.concat([W(0, FARM_GATE_DM), W(47.2, FARM_GATE_DM)]);
      into.push(W(51.2, 14), W(51.2, 22), ...loop.slice(1), W(66, 16), W(66, 9));
      const back = [W(66, 9), W(66, 21)];
      const out = [W(66, 21), W(66, 14)].concat(far ? [W(68, 11), W(72, FARM_GATE_DM)].concat(strip.slice().reverse(), lane.slice(0, -1).reverse())
        : [W(64, 11), W(60, FARM_GATE_DM), W(44, FARM_GATE_DM), W(0, FARM_GATE_DM)].concat(lane.slice().reverse()));
      return { into, back, out, U };
    }
// A point along a polyline (extended straight past both ends), and the length
function farmHaulLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); return L; }
function farmHaulAt(P, s, out) {
      if (s <= 0) { const a = P[0], b = P[1], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; out.x = a.x + (b.x - a.x) / l * s; out.z = a.z + (b.z - a.z) / l * s; return out; }
      let acc = 0;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], l = Math.hypot(b.x - a.x, b.z - a.z);
        if (acc + l >= s || i === P.length - 1) { const t = (s - acc) / (l || 1); out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; return out; }
        acc += l;
      }
      return out;
    }
function farmHaulEnsure3D() {
      if (farmHaulV.truck || typeof farmGroup === 'undefined' || !farmGroup || typeof farmHaulTruckModel !== 'function') return Boolean(farmHaulV.truck);
      farmHaulV.truck = farmHaulTruckModel(); farmHaulV.trailer = farmHaulTrailerModel();
      [farmHaulV.truck, farmHaulV.trailer].forEach((m, i) => { m.visible = false; m.userData.haulRig = true; m.userData.vehicleId = FARM_HAUL_IDS[i]; m.userData.vsVehicle = m.userData.solidMover = true; m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } if (typeof chunkDynamic !== 'undefined') chunkDynamic.add(o); }); farmGroup.add(m); });
      return true;
    }
// Where the rig is: the truck at s along the leg; the trailer's hitch 4.4 m behind the truck's front and its
// rear 9.5 m further (reversing, the body lies ahead of s along the leg, since the rig points the other way)
const farmHaulTmp = { f: { x: 0, z: 0 }, h: { x: 0, z: 0 }, r: { x: 0, z: 0 } };
function farmHaulPose(P, s, rev) {
      const D = FARM_HAUL_DIM, U = FARM_U, T = farmHaulTmp, k = rev ? 1 : -1;
      farmHaulAt(P, s, T.f); farmHaulAt(P, s + k * D.hitch * U, T.h); farmHaulAt(P, s + k * (D.hitch + D.neckL + D.trailerL) * U, T.r);
      return T;
    }
function farmHaulPlace(P, s, rev) {
      const T = farmHaulPose(P, s, rev), tr = farmHaulV.truck, tl = farmHaulV.trailer;
      if (!tr) return T;
      const ht = Math.atan2(-(T.f.z - T.h.z), T.f.x - T.h.x), hl = Math.atan2(-(T.h.z - T.r.z), T.h.x - T.r.x);
      // (each stands on its wheels: the truck on its front axle and the rear one under the hitch, the trailer on the hitch and its own
      // axles; laid from nose to tail it went into the top of the farm's ramp)
      const D = FARM_HAUL_DIM, U = FARM_U, on = (a, b, k) => farmHaulGroundY(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k);
      const yh = farmHaulGroundY(T.h.x, T.h.z), up = Math.atan2(on(T.f, T.h, D.axle / D.hitch) - yh, (D.hitch - D.axle) * U), back = D.neckL + D.trailerAxle, ut = Math.atan2(yh - on(T.h, T.r, back / (D.neckL + D.trailerL)), back * U);
      tr.rotation.order = tl.rotation.order = 'YZX';
      tr.position.set(T.f.x, yh + Math.tan(up) * D.hitch * U, T.f.z); tr.rotation.set(0, ht, up);
      tl.position.set(T.h.x, yh, T.h.z); tl.rotation.set(0, hl, ut);
      tr.visible = true; tl.visible = true;
      return T;
    }
// --- Nothing goes through it, it goes through nothing ---------------------------------------------------------
// Its real body (js/vehiclesolid.js) on its way: vehicles and people ahead are waited for, a little short of them; the way itself was
// measured clear of what stands along it (both sites; but the farm gate, which is opened for it). It is solid to all the others.
const FARM_HAUL_IDS = ['haul-truck', 'haul-trailer'], FARM_HAUL_SHORT = 3, FARM_HAUL_LOOK = 9;
const farmHaulSolidOn = () => typeof vsBoxes === 'function' && typeof vsReady === 'function' && vsReady() && Boolean(farmHaulV.truck) && farmHaulMeasured();
// (measured as it is drawn: hidden, before it comes, it has no body to vsBoxes)
function farmHaulMeasured() {
      [farmHaulV.truck, farmHaulV.trailer].forEach((m, i) => {
        if (vsBoxes(FARM_HAUL_IDS[i], m).out.length) return;
        const was = m.visible; m.visible = true; delete vsShapes[FARM_HAUL_IDS[i]]; vsBoxes(FARM_HAUL_IDS[i], m); m.visible = was;
      });
      return true;
    }
function farmHaulBody(P, s, rev) {
      const T = farmHaulPose(P, s, rev), at = (id, m, x, z, a) => vsPlace(vsBoxes(id, m).out, x, farmHaulGroundY(x, z), z, a);
      return at('haul-truck', farmHaulV.truck, T.f.x, T.f.z, Math.atan2(-(T.f.z - T.h.z), T.f.x - T.h.x)).concat(at('haul-trailer', farmHaulV.trailer, T.h.x, T.h.z, Math.atan2(-(T.h.z - T.r.z), T.h.x - T.r.x)));
    }
// How far on it may go before it meets something, at most `look`: { free, by }
function farmHaulFree(P, s, rev, look = FARM_HAUL_LOOK) {
      const T = farmHaulPose(P, s, rev), cx = (T.f.x + T.r.x) / 2, cz = (T.f.z + T.r.z) / 2, r = FARM_HAUL_DIM.rigL * FARM_U / 2 + look + 1, near = [];
      vsVehiclesNear(cx, cz, r, new Set(FARM_HAUL_IDS), near); vsPeopleNear(cx, cz, r, near);
      if (!near.length) return { free: look, by: null };
      const was = vsTouches(farmHaulBody(P, s, rev), near, 0.15);
      const end = farmHaulLen(P) + 0.5;
      for (let d = 1; d <= look; d++) for (const [w, q] of vsTouches(farmHaulBody(P, s + d, rev), near, 0.15)) if (!(w.living && s + d > end) && q > (was.get(w) || 0) + 1e-5) return { free: d - 1, by: w };   // (out of what it stands in it may go; nor does it wait for a cow behind the pen's fence, past where it stops)
      return { free: look, by: null };
    }
// The rigs that are there now (the one on its way, one left out on the road), for the last check and the planners of the others
function farmHaulRigs() {
      const out = [], R = farmHaulV.run, add = (o, going) => { [o.truck, o.trailer].forEach((m, i) => { if (m && m.visible && m.parent) out.push({ id: FARM_HAUL_IDS[i], name: 'the livestock hauler', m, going }); }); };
      add(farmHaulV, Boolean(R && !R.waiting && !R.held)); if (farmHaulV.parked) add(farmHaulV.parked, false);
      return out;
    }
// (told to the others at the end of js/scriptmoves.js, which is loaded after them)
// Vehicles that stand in its way (or that he is driving there), over the whole of its way in, back and out again
function farmHaulInWay(ways) {
      const found = new Set(), all = []; if (!farmHaulSolidOn()) return [];
      vsVehiclesNear(0, 0, 1e6, new Set(FARM_HAUL_IDS), all);
      // (one measured while it was not drawn has no body yet: by the room it takes where it is parked. Without this the first such vehicle, anywhere, called the hauler off for good)
      for (const w of all) if (!w.boxes.length) { const v = state.vehicles.find(o => o.id === w.id); if (v) { const y = farmHaulGroundY(v.x, v.z); w.boxes = [{ ...parkRoomBox(parkRoomOf(v.kind), v.x, v.z, v.rotY || 0), y0: y, y1: y + 3 }]; } }
      for (const [P, rev, s0 = 0] of ways) for (let s = s0, L = farmHaulLen(P); s <= L; s += 1.5) {
        const T = farmHaulPose(P, s, rev), near = all.filter(w => w.boxes.length && !found.has(w.id) && Math.hypot(w.boxes[0].x - T.h.x, w.boxes[0].z - T.h.z) < 45);
        if (near.length) for (const w of vsTouches(farmHaulBody(P, s, rev), near, 0.4).keys()) found.add(w.id);
      }
      return [...found];
    }
// Before the hauler is let in he drives what he left in its way off to the side. False when one cannot be moved: it comes another time
async function farmHaulClearWay(ways) {
      if (typeof smMakeWay !== 'function') return true;
      // (any way round it ends up standing: clear of the hauler's way by its own length)
      const clear = (x, z, r) => ways.every(([P, , s0 = 0]) => { const q = { x: 0, z: 0 }; for (let s = s0, L = farmHaulLen(P); s <= L; s += 2) { farmHaulAt(P, s, q); if (Math.hypot(q.x - x, q.z - z) < r + 2.4) return false; } return true; });
      return smMakeWay(() => farmHaulInWay(ways), clear, 'the hauler', typeof farmGo === 'function' ? farmGo : null);
    }
// Nobody watching (no pop-in). The farm's things are drawn when the camera is within 420 units of the site box
// grown by 60 (js/farm.js farmVisibilityFrame): past that nothing of the farm shows, so nothing can pop. Within it,
// what matters is whether any part of the thing (the whole 22-unit rig, a lying cow) is inside the camera's view.
function farmHaulDrawnNow() {
      const S = typeof farmSite === 'function' && farmSite();
      if (!S || typeof camera === 'undefined' || !camera) return false;
      const cx = Math.max(S.minX - 60, Math.min(S.maxX + 60, camera.position.x)), cz = Math.max(S.minZ - 60, Math.min(S.maxZ + 60, camera.position.z));
      return Math.hypot(camera.position.x - cx, camera.position.z - cz) < 420;
    }
const farmHaulSee = typeof THREE !== 'undefined' && THREE.Frustum ? { fr: new THREE.Frustum(), pm: new THREE.Matrix4(), box: new THREE.Box3(), v: new THREE.Vector3() } : null;
// pts: world points ({x, z}) the thing covers; pad: how far it reaches past them (units); h: its height
// always: the thing is drawn whatever the distance (the rig), so only the camera's view counts
function farmHaulBoxUnseen(pts, pad = 2, h = 4, always = false) {
      if (!farmHaulSee || typeof camera === 'undefined' || !camera) return true;
      if (!always && !farmHaulDrawnNow()) return true;
      const S = farmHaulSee;
      S.box.makeEmpty();
      for (const p of pts) { const y = farmHaulGroundY(p.x, p.z); S.box.expandByPoint(S.v.set(p.x, y, p.z)); S.box.expandByPoint(S.v.set(p.x, y + h, p.z)); }
      S.box.expandByScalar(pad);
      camera.updateMatrixWorld();
      // (so far off that nothing of it shows: its nearest corner deeper than farmHaulGoneDepth())
      if (farmHaulNearestDepth(S.box) > farmHaulGoneDepth()) return true;
      S.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      S.fr.setFromProjectionMatrix(S.pm);
      return !S.fr.intersectsBox(S.box);
    }
// How deep into the view (view-space depth, what the fog uses) a thing has to be to be gone: past the camera's far
// plane, past the look's edge fade (js/look.js LOOK.edgeFade.to: everything is fog by then), or where the scene's
// own fog, as it is right now, leaves under 1% of it showing (FogExp2: shown = exp(-(depth·density)²), so
// depth > 2.146 / density; linear Fog: its far)
function farmHaulGoneDepth() {
      let d = camera.far || 2400;
      if (typeof LOOK_FOG_OK !== 'undefined' && LOOK_FOG_OK && typeof LOOK !== 'undefined' && LOOK.edgeFade && LOOK.edgeFade.to) d = Math.min(d, LOOK.edgeFade.to);
      const f = typeof scene !== 'undefined' && scene ? scene.fog : null;
      if (f && f.isFogExp2 && f.density > 0) d = Math.min(d, 2.146 / f.density);
      else if (f && f.isFog && f.far) d = Math.min(d, f.far);
      return d;
    }
const farmHaulCorner = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
function farmHaulNearestDepth(box) {
      let m = Infinity;
      for (let i = 0; i < 8; i++) {
        farmHaulCorner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse);
        m = Math.min(m, -farmHaulCorner.z);
      }
      // (the box reaches round the camera: it is near)
      return box.containsPoint(camera.position) ? 0 : m;
    }
function farmHaulUnseen(p) { return farmHaulBoxUnseen([p], 2.5 * FARM_U, 2 * FARM_U); }
// The whole rig where it would stand at s along a leg
function farmHaulRigUnseen(P, s, rev) { const T = farmHaulPose(P, s, rev); return farmHaulBoxUnseen([{ x: T.f.x, z: T.f.z }, { x: T.h.x, z: T.h.z }, { x: T.r.x, z: T.r.z }], 1.5 * FARM_U, 3 * FARM_U, true); }
// Drive a leg: forward (or in reverse) at a farm-road speed, slowing for the end. It steps on the game's frames,
// and on a slow timer when none are drawn (a hidden tab: keloNextFrame), so it always gets to the end.
const farmHaulNext = () => (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 50)));
// Until a frame has really been drawn with the rig where it is now (two animation frames), or 3 s (a hidden tab
// draws nothing, so nothing can be seen there anyway)
function farmHaulDrawnFrame() {
      return new Promise(res => {
        let done = false;
        const t = setTimeout(() => { done = true; res(); }, 3000);
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => requestAnimationFrame(() => { if (!done) { clearTimeout(t); res(); } }));
      });
    }
// (s0: where along the leg it starts; stopAt(s): stop there once it says so, e.g. the first spot out of view)
// Where along a path it goes through the farm gate (null: it doesn't)
function farmHaulGateS(P) {
      if (typeof farmGatePoint !== 'function' || !state.farm || !state.farm.land || !(state.farm.land.fenced >= 1)) return null;
      const g = farmGatePoint(), L = farmHaulLen(P), p = { x: 0, z: 0 };
      let best = null, bd = 2;
      for (let s = 0; s <= L; s += 0.5) { farmHaulAt(P, s, p); const d = Math.hypot(p.x - g.x, p.z - g.z); if (d < bd) { bd = d; best = s; } }
      return best;
    }
async function farmHaulDrive(P, rev, mps, s0 = 0, stopAt = null) {
      const L = farmHaulLen(P), U = FARM_U;
      // (a shut gate ahead: it stops with its nose 3 m short of it until the gate is open)
      const sG = rev ? null : farmHaulGateS(P), sStop = sG == null ? null : sG - 3 * U;
      const r = farmHaulV.run = { P, rev, s: s0, L, mps };
      if (!farmHaulV.truck) { r.s = L; farmHaulV.run = null; return true; }
      farmHaulPlace(P, s0, rev);
      // (brought in from back along the road: drawn there, out of view, before it moves)
      if (s0 > 0) await farmHaulDrawnFrame();
      const ran = keloClock();
      let last = 0;
      let stopped = false;
      while (r.s < L && !stopped) {
        if (stopAt && stopAt(r.s)) break;
        await farmHaulNext();
        if (farmHaulV.run !== r) return false;
        const at = ran(), dt = Math.min(5, (at - last) / 1000) * farmFastK(); last = at;
        const left = L - r.s, v = mps * U * (stopAt ? 1 : Math.max(0.25, Math.min(1, left / (6 * U))));
        let ns = Math.min(L, r.s + v * dt);
        // (something ahead: slower, and to a stand a little short of it, until it is gone)
        if (farmHaulSolidOn()) {
          const F = farmHaulFree(P, r.s, rev), room = F.by ? Math.max(0, F.free - FARM_HAUL_SHORT) : Infinity;
          if (F.by) ns = Math.min(ns, r.s + Math.min(room, Math.sqrt(2 * 2.5 * U * room) * dt));
          if (F.by && ns - r.s < 0.02) { ns = r.s; if (!r.held) { r.held = performance.now(); drvNote('hauler-waits', { by: F.by.name, at: [+farmHaulTmp.f.x.toFixed(1), +farmHaulTmp.f.z.toFixed(1)] }); } } else r.held = 0;
          if (r.held && performance.now() - r.held > FARM_HAUL_WAIT.held) { farmHaulV.lastS = r.s; farmHaulV.run = null; return false; }
        }
        if (sG != null && r.s <= sStop + 0.01 && ns > sStop && !farmGateOpen()) { ns = Math.max(r.s, sStop); r.waiting = true; } else r.waiting = false;
        // (with a stop test, checked every 2 units along the way, so it stops at the first spot that passes it)
        if (stopAt) { for (let q = r.s + 2; q < ns; q += 2) if (stopAt(q)) { r.s = q; stopped = true; break; } }
        if (!stopped) r.s = ns;
        const T = farmHaulPlace(P, r.s, rev);
        // the cattle that are aboard ride along in the box
        if (farmHaulV.aboard && farmHaulV.aboard.length) farmHaulCarry(T);
      }
      farmHaulV.lastS = r.s;
      farmHaulV.run = null;
      return true;
    }
// Where he stands while the rig comes through the gate at sG along P: at the latch, or as little further in or along the fence as it takes
// for the whole rig to pass clear of him. Null: nowhere (he stays where he is)
function farmHaulAside(P, sG) {
      const L = farmHaulLen(P), poses = [], u = FARM_U, at = farmGateLatch('in'), far = 1.3 * u + 1.2;
      for (let s = Math.max(0, sG - 25); s <= Math.min(L, sG + 45); s++) { const T = farmHaulPose(P, s, false); poses.push([T.f, T.h, T.r].map(q => ({ x: q.x, z: q.z }))); }
      const off = (p, a, b) => { const x = b.x - a.x, z = b.z - a.z, k = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1))); return Math.hypot(p.x - a.x - x * k, p.z - a.z - z * k); };
      const clear = p => poses.every(([f, h, r]) => off(p, f, h) >= far && off(p, h, r) >= far);
      if (clear(at)) return at;
      const along = -(FARM_GATE_HALF_W / u - 0.3);
      // (first further in along the lane: at the west farm the next fence runs 1.3 beside the latch, and one spot further along he stood across it)
      for (let k = 0; k <= 12; k++) for (const a of k ? [1.8, 3, 4.5] : [3, 4.5, 6, 8, 10]) { const p = farmGateSpot(a, along - k); if (clear(p) && !(typeof pointBlocked === 'function' && pointBlocked(p.x, p.z, p)) && Math.abs(farmHaulGroundY(p.x, p.z) - farmHaulGroundY(at.x, at.z)) < 0.8 * u) return p; }
      return null;
    }
// Kelo is there to receive it: he walks to the gate, opens it for the rig, and once the trailer is through
// shuts it again (unless someone else is still going through). sNow: how far along P the truck is now.
async function farmGateHaul(P, sNow, done) {
      const sG = farmHaulGateS(P);
      if (sG == null) return true;
      const R = farmGateRt, rig = FARM_HAUL_DIM.rigL * FARM_U;
      R.holders.add('hauler');
      try {
        if (!(await farmGo(farmGateLatch('in'), 240000))) return false;
        if (!farmGateOpen()) { const back = farmSay('Opening the gate for the hauler', '🚪', 'Chain off, swing it in, and wave him through.'); await farmGateSwing(true); back(); }
        // (out of its way while it comes through: at the latch he stood in it at the west farm, it waited for him and left with the cattle aboard)
        const aside = farmHaulAside(P, sG); if (aside) await farmGo(aside, 60000);
        // (until the trailer's rear is through and clear of the leaf, which swings in after it, or the drive is over)
        while (!done() && sNow() - rig < sG + FARM_GATE_LEAF_LEN + 1.5) await farmPause(400);
      } finally { R.holders.delete('hauler'); }
      if (!R.holders.size && !R.busy && farmGateOpen()) {
        if (!(await farmGo(farmGateLatch('in'), 240000))) return false;
        const back = farmSay('Shutting the gate behind the hauler', '🚪', 'Swing it to and chain it.');
        await farmGateSwing(false);
        back();
      }
      return true;
    }
// Walk sprites along their paths until they arrive (or ms runs out): the farm's frame moves them when it draws;
// when it doesn't (a hidden tab, the farm far off), they step here on the clock, so nothing waits and then jumps
async function farmHaulWalk(list, ms) {
      const t0 = Date.now();
      let last = performance.now();   // (the plain clock: this steps them only while the farm is not drawn)
      while (list.some(s => s && s.path.length > s.pi) && Date.now() - t0 < ms) {
        await farmHaulNext();
        const now = performance.now(), dt = Math.min(5, (now - last) / 1000) * farmFastK(); last = now;
        if (now - (farm2V.steppedAt || 0) > 300) {
          const lv = farm2Level();
          // (in small steps, so a long wake doesn't cut corners off the route)
          for (let left = dt; left > 0; left -= 0.25) list.forEach(s => { if (s && s.path.length > s.pi) farm2StepSprite(s, Math.min(0.25, left), now, lv, false); });
        }
      }
      return !list.some(s => s && s.path.length > s.pi);
    }
// Slots in the trailer box (along its centre line) for the cattle aboard
function farmHaulSlot(T, i, out) {
      const t = 0.25 + i * 0.22, x = T.r.x + (T.h.x - T.r.x) * Math.min(0.85, t), z = T.r.z + (T.h.z - T.r.z) * Math.min(0.85, t);
      out.x = x; out.z = z; return out;
    }
const farmHaulSlotP = { x: 0, z: 0 };
function farmHaulCarry(T) {
      const h = Math.atan2(-(T.h.z - T.r.z), T.h.x - T.r.x);
      // (each on the trailer's own floor, up its step and in to her place on her own feet, left and right in turn)
      const c = Math.cos(h), n = Math.sin(h), fl = (farmHaulV.trailer ? farmHaulV.trailer.position.y : getAnalyticalGroundHeight(T.r.x, T.r.z)) + 0.46 * FARM_U;
      farmHaulV.aboard.forEach((s, i) => {
        farmHaulSlot(T, i, farmHaulSlotP); const o = (i & 1 ? 0.42 : -0.42) * FARM_U, k = s.in == null ? 1 : s.in, x = farmHaulSlotP.x + n * o, z = farmHaulSlotP.z + c * o;
        if (k < 1) { s.berth = { x, z, h, y: fl }; return; }
        s.x = x; s.z = z; s.h = h; s.deck = fl - Math.hypot(x - T.h.x, z - T.h.z) * Math.sin(farmHaulV.trailer ? farmHaulV.trailer.rotation.z : 0);   // (on the floor as it lies: up the farm's ramp she stood through it, BUG-697)
      });
    }
// The rear gate swings in 2.5 s (on the game's frames, or its slow timer in a hidden tab: keloTween)
async function farmHaulGate(open) {
      const g = farmHaulV.trailer && farmHaulV.trailer.userData.gate;
      if (!g) return farmPause(200);
      const from = g.rotation.y, to = open ? -Math.PI * 0.95 : 0;
      if (typeof keloTween === 'function') await keloTween(2500 / farmFastK(), k => { g.rotation.y = from + (to - from) * k; });
      else g.rotation.y = to;
      return true;
    }
function farmHaulHide() {
      [farmHaulV.truck, farmHaulV.trailer].forEach(m => { if (m) m.visible = false; });
      (farmHaulV.aboard || []).forEach(s => { s.boarded = false; farm2V.sprites.delete(s.id); });
      farmHaulV.aboard = [];
    }
// The roads a truck from the highway takes to the lane's start (world units, from far to near, as SITE.roads has
// them): the east site's lane begins at the end of Farm Road, reached up East Road and round the plants' one-way
// truck loop; the benchland's lane begins at the top of Helipad Lane. Leaving, it goes back the same way (the
// loop's last side runs west, the way out).
const FARM_HAUL_ROADS = {
  east: { into: [[65, 5.2], [92, 2], [112, -12], [132, -22], [146, -22], [146, -57.45], [292, -57.45], [292, -22], [298, -22], [312, -24]],
    out: [[312, -24], [298, -22], [292, -22], [146, -22], [132, -22], [112, -12], [92, 2], [65, 5.2]] },
  west: { into: [[106, -106], [140, -120], [182, -170]], out: [[182, -170], [140, -120], [106, -106]] }
};
// With the LA expansion on, Helipad Lane and its level crossing are gone (js/sitedata.js helipad_lane laOff): the
// benchland's rig comes by Bridge Lane, over the rail bridge, down its east ramp and along the Helipad link (the
// roads as SITE.roads has them), and leaves the link 27 units before its end, which points at the pad: a 15 m bend
// south, a straight past the pad's east side and a 12.5 m bend round into the lane start heading up it, at least
// 14 units from the pad's centre (r 7.5). (It drove the LA-off lane across the rail at ground level before.)
const FARM_HAUL_WEST_LA = { roads: ['bridge_lane', 'rail_bridge', 'rail_bridge_east', 'helipad_link'],
  link: [[230.69, -191.56], [228.09, -190.09], [225.69, -188.32], [223.53, -186.26], [221.64, -183.95], [220.06, -181.42], [218.8, -178.71], [217.88, -175.87], [217.33, -172.94], [217.14, -169.96], [217.33, -166.98], [217.88, -164.05], [217.96, -163.73], [218.47, -160.83], [218.56, -157.88], [218.2, -154.96], [217.42, -152.11], [216.23, -149.41], [214.66, -146.92], [212.74, -144.69], [210.51, -142.76], [208.02, -141.18], [205.32, -139.98], [202.48, -139.19], [199.55, -138.83], [196.61, -138.91], [193.7, -139.41], [190.9, -140.34], [188.27, -141.67], [185.86, -143.37], [183.73, -145.41], [181.92, -147.74], [180.47, -150.31], [179.42, -153.06], [178.78, -155.94], [178.58, -158.88], [178.8, -161.82], [179.46, -164.69], [180.54, -167.44], [182, -170]] };
function farmHaulWestLA() {
      const pts = [];
      for (const id of FARM_HAUL_WEST_LA.roads) {
        const r = SITE.roads.find(o => o.id === id);
        if (!r || (typeof keloRoadActive === 'function' && !keloRoadActive(r))) return null;
        r.pts.forEach(p => { const q = pts[pts.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01) pts.push(p); });
      }
      // (off the link's last straight where the connector starts)
      pts.pop();
      const into = pts.concat(FARM_HAUL_WEST_LA.link);
      return { into, out: into.slice().reverse() };
    }
// The ground the rig stands on: the drawn hills, or the rail bridge's deck and ramps with LA on (its route never
// goes under the bridge, js/railbridge.js)
function farmHaulGroundY(x, z) {
      const y = getAnalyticalGroundHeight(x, z), b = typeof railBridgeRawSurfaceAt === 'function' ? railBridgeRawSurfaceAt(x, z) : null;
      return b !== null && b > y ? b : y;
    }
// How long it waits for the lane's start to be out of view before coming in from farther back instead (ms; tests shorten it)
const FARM_HAUL_WAIT = { held: 300000, in: 180000, giveUp: 360000, leave: 600000 };
function farmHaulRoads() {
      const S = farmSite(), R = S && (S.id === 'west' && typeof laExpansionOn === 'function' && laExpansionOn() ? farmHaulWestLA() : FARM_HAUL_ROADS[S.id]);
      if (!R) return null;
      const P0 = farmLanePoints()[0];
      // (only if the lane really starts where the road ends)
      if (!P0 || Math.hypot(P0[0] - R.into[R.into.length - 1][0], P0[1] - R.into[R.into.length - 1][1]) > 1) return null;
      return { into: R.into.map(([x, z]) => ({ x, z })), out: R.out.map(([x, z]) => ({ x, z })) };
    }
// Where to bring it in from when the lane's start is in view: the farthest spot back along the road where the
// whole rig is out of view (sampled every 8 units). null: every spot is in view, so it keeps waiting.
function farmHaulPickSpawn(into) {
      const R = farmHaulRoads();
      if (!R) return null;
      const P = R.into.concat(into.slice(1)), Lr = farmHaulLen(R.into);
      for (let back = Lr; back > 0; back -= 8) {
        if (farmHaulRigUnseen(P, Lr - back, false)) return { P, s: Lr - back, back: Math.round(back) };
      }
      return null;
    }
// Leaving: one drive, the lane out and on along the road (one polyline, as coming in), so the trailer always
// follows the path it is on. It stops at the lane's end if the whole rig is out of view there, else at the first
// spot along the road where it is (checked every 2 units); if the road runs out in view, it waits at its end.
function farmHaulOutPath(legs) { const R = farmHaulRoads(); return R ? legs.out.concat(R.out.slice(1)) : legs.out; }
async function farmHaulLeave(legs, P = farmHaulOutPath(legs)) {
      const Lo = farmHaulLen(legs.out), L = farmHaulLen(P);
      if (P === legs.out) await farmHaulDrive(P, false, 4.2);
      // (along the lane at its own pace, then on along the road to the first spot out of view)
      else await farmHaulDrive(P, false, 4.2, 0, s => s >= Lo && farmHaulRigUnseen(P, s, false));
      const s = Math.min(farmHaulV.lastS != null ? farmHaulV.lastS : L, L);
      if (await farmHaulWaitUnseen(P, s, false, FARM_HAUL_WAIT.leave)) return true;
      // still in view past the cap: it stays parked where it is (it is never hidden in view) and goes once it is
      // out of view; the hauler is free for the next visit meanwhile (a fresh rig)
      farmHaulParkOut(P, s);
      return false;
    }
// (there is only ever one parked rig: farmHaulV.parked. The next visit takes it over and drives on from there;
// it doesn't make a second one)
function farmHaulParkOut(P, s) {
      // (the cattle aboard stay in its box with it)
      const parked = { truck: farmHaulV.truck, trailer: farmHaulV.trailer, P, s, aboard: farmHaulV.aboard || [] };
      farmHaulV.truck = null; farmHaulV.trailer = null; farmHaulV.aboard = [];
      farmHaulV.parked = parked;
      farmLog('The hauler is parked out on the road: it goes once no one is watching');
      (async () => {
        while (farmHaulV.parked === parked && !farmHaulRigUnseen(parked.P, parked.s, false)) await farmPause(2000);
        if (farmHaulV.parked !== parked) return;   // (already gone)
        await farmHaulDrawnFrame();
        if (farmHaulV.parked === parked && farmHaulRigUnseen(parked.P, parked.s, false)) farmHaulRemoveParked();
      })();
    }
// The parked rig goes (only ever called with it out of view): hidden, out of the scene, its geometry let go
function farmHaulRemoveParked() {
      const parked = farmHaulV.parked;
      if (!parked) return;
      farmHaulV.parked = null;
      [parked.truck, parked.trailer].forEach(m => {
        if (!m) return;
        m.visible = false; if (m.parent) m.parent.remove(m);
        m.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });   // (materials are shared: farmMat)
      });
      parked.aboard.forEach(q => { q.boarded = false; if (typeof farm2V !== 'undefined') farm2V.sprites.delete(q.id); });
    }
// The next visit with a rig parked out on the road: the parked one never moves again (it only ever goes out of
// view), and there is only ever one rig. With sold cattle still aboard: called off at once (another time). Out of
// view: it goes now and the visit builds a fresh rig. In view: the visit waits a while for it to go out of view,
// and is called off (another time) if it doesn't. true: clear to go; false: called off.
async function farmHaulClearParked() {
      const pk = farmHaulV.parked;
      if (!pk) return true;
      if (pk.aboard.length) return false;
      const t0 = Date.now();
      while (farmHaulV.parked === pk && !farmHaulRigUnseen(pk.P, pk.s, false) && Date.now() - t0 < FARM_HAUL_WAIT.in) await farmPause(1000);
      if (farmHaulV.parked !== pk) return true;
      if (!farmHaulRigUnseen(pk.P, pk.s, false)) return false;
      farmHaulRemoveParked();
      return true;
    }
// Wait (up to a few minutes) until nobody can see the whole rig where it appears or disappears
async function farmHaulWaitUnseen(P, s, rev, ms = 180000) {
      const t0 = Date.now();
      while (!farmHaulRigUnseen(P, s, rev) && Date.now() - t0 < ms) await farmPause(1000);
      return farmHaulRigUnseen(P, s, rev);
    }

// The visit. job: { unload: [{ kind, qty }] (bought cattle), hens: n, load: [departure ids] (sold cattle) }
// (one visit at a time: busy from the moment it is booked until the rig has left the farm; another waits its turn)
let farmHaulBusy = false;
async function farmHaulVisit(job) {
      const tw = Date.now();
      while (farmHaulBusy && Date.now() - tw < 900000) await farmPause(1000);
      if (farmHaulBusy) return false;
      farmHaulBusy = true;
      let handedOff = false;
      const X = farm2State(), gotIn = { cattle: [], hens: 0 };
      try {
        if (!(await farmHaulClearParked())) { farmLog('The hauler is still out on the road: it comes another time'); return false; }
        const legs = farmHaulLegs(), has3D = farmHaulEnsure3D() && typeof farm2Ensure3D === 'function' && farm2Ensure3D();
        // it comes in from the road at the end of the lane: not while that spot is in view
        let inP = legs.into, inS = 0;
        const tIn = Date.now();
        if (has3D && !(await farmHaulWaitUnseen(legs.into, 0, false, FARM_HAUL_WAIT.in))) {
          // the lane's start stays in view: it comes in from farther back along the road, where it is out of view
          let pick = farmHaulPickSpawn(legs.into);
          while (!pick && !farmHaulRigUnseen(legs.into, 0, false)) {
            // (everywhere it could come from has been in view this long: called off before it ever shows)
            if (Date.now() - tIn > FARM_HAUL_WAIT.giveUp) { farmLog('The hauler could not come in without being seen: it comes another time'); return false; }
            await farmPause(1000); pick = farmHaulPickSpawn(legs.into);
          }
          if (pick) { inP = pick.P; inS = pick.s; farmLog(`The hauler comes in up the road from ${pick.back} units back`); }
        }
        // (nothing of his stands in its way, there and back again)
        if (has3D && !(await farmHaulClearWay([[inP, false, inS], [legs.back, true], [farmHaulOutPath(legs), false]]))) { farmLog('Something stood in the hauler\'s way: it comes another time'); return false; }
        farmLog(job.load && job.load.length ? 'The livestock hauler is coming for the animals I sold' : 'The livestock hauler is on its way');
        const inRun = farmHaulDrive(inP, false, 4.2, inS), inL = farmHaulLen(inP);
        let inDone = false; inRun.then(() => { inDone = true; }, () => { inDone = true; });
        // (it stops short of the shut gate: he opens it for it and shuts it behind it)
        if (has3D && !(await farmGateHaul(inP, () => (farmHaulV.run && farmHaulV.run.P === inP ? farmHaulV.run.s : inL), () => inDone))) {
          farmHaulV.run = null;
          await inRun;
          return false;
        }
        // (held up for good: it is left standing where it is and goes when nobody looks, it does not vanish)
        if (!(await inRun)) { if (farmHaulV.truck && farmHaulV.truck.visible) farmHaulParkOut(inP, farmHaulV.lastS || 0); return false; }
        if (!(await farmHaulDrive(legs.back, true, 1.2)) && farmHaulV.truck) { farmHaulParkOut(legs.back, farmHaulV.lastS || 0); return false; }
        if (farmHaulV.trailer) farmHaulV.trailer.userData.parked = true;
        await farmHaulGate(true);
        const T = farmHaulPose(legs.back, farmHaulLen(legs.back), true), U = FARM_U;
        // bought cattle: they walk off the back of the trailer and in at the pen's south gate
        const order = [];
        (job.unload || []).forEach(({ kind, qty }) => { for (let i = 0; i < qty; i++) order.push([kind, i, qty]); });
        if (order.length) {
          for (let i = 0; i < order.length; i++) {
            const [kind, k, qty] = order[i];
            if (!farm2TakeIncoming(kind, 1)) continue;   // (already delivered: a reload in the middle of the visit)
            const a = farm2HaulNewCow(kind, k, qty);
            gotIn.cattle.push(a);
            X.herd.push(a);
            if (has3D) {
              farmHaulSlot(T, i, farmHaulSlotP);
              const s = farm2NewSprite(a.id, a.kind, farmHaulSlotP.x, farmHaulSlotP.z, 'pen');
              s.ref = a; s.h = Math.atan2(-(T.r.z - T.h.z), T.r.x - T.h.x);
              const gate = farmWorld(66, FARM2_LAYOUT.pen.d0 + 2.5);   // (in at the loading gate, beside the trailer's rear)
              s.path = [{ x: T.r.x, z: T.r.z }, { x: gate.x, z: gate.z }]; s.pi = 0; s.mode = 'walk';
              farm2V.sprites.set(a.id, s);
            }
            farmSay('The cattle are here', '🐄', `${a.name} steps down out of the trailer and walks in at the pen gate.`);
            await farmPause(2500);
          }
          // (until the last one is off the trailer and through the gate)
          const t0 = Date.now();
          if (has3D) await farmHaulWalk(gotIn.cattle.map(a => farm2V.sprites.get(a.id)), 120000);
          farm2Place3D();
          farm2Log(`${gotIn.cattle.length} cattle off the hauler into the pen`);
        }
        // sold cattle: from wherever they are, through the gates to the pen and up into the trailer
        const leaving = (job.load || []).map(id => X.departures.find(q => q.id === id)).filter(q => q && q.why !== 'dead');
        if (leaving.length) {
          farmHaulV.aboard = farmHaulV.aboard || [];
          for (const q of leaving) {
            const s = has3D ? farm2V.sprites.get(q.id) : null;
            if (s) {
              s.path = farmBarnWay(s, 'pen'); s.path.push({ x: T.r.x, z: T.r.z }); s.pi = 0; s.mode = 'walk'; s.area = 'trailer';
              const t0 = Date.now();
              await farmHaulWalk([s], 600000);
              s.boarded = true; s.in = 0; farmHaulV.aboard.push(s);
              farmHaulCarry(T);
            }
            farmSay('Loading', '🐄', `${q.name} walks up into the trailer.`);
            X.departures = X.departures.filter(o => o.id !== q.id);
            await farmPause(1500);
          }
        }
        await farmHaulGate(false);
        // the hens come in crates: he carries them from the trailer to the run, three trips
        if (job.hens > 0) gotIn.hens = await farmHaulHens(job.hens, T);
        // and away, down the lane; it leaves the farm once out of sight
        handedOff = true;
        const outP = farmHaulOutPath(legs);
        let outDone = false;
        const leave = (async () => {
          try {
            if (farmHaulV.trailer) farmHaulV.trailer.userData.parked = false;
            await farmHaulLeave(legs, outP);
            // (a frame drawn with it standing out of view before it goes: at a low frame rate the last frame drawn
            // could otherwise still show it where it was before, in view)
            await farmHaulDrawnFrame();
          } finally { outDone = true; farmHaulHide(); farmHaulBusy = false; }
        })();
        // (he sees it out through the gate and shuts it after it)
        let outS = 0;
        const outNow = () => { if (farmHaulV.run && farmHaulV.run.P === outP) outS = Math.max(outS, farmHaulV.run.s); else if (outS > 0 && farmHaulV.lastS != null) outS = Math.max(outS, farmHaulV.lastS); return outS; };
        if (has3D) farmSay('Seeing the hauler out', '🚚');
        if (has3D && !(await farmGateHaul(outP, outNow, () => outDone))) farmHaulV.run = null;
        void leave;
        return gotIn;
      } finally { if (!handedOff) { farmHaulHide(); farmHaulV.run = null; farmHaulBusy = false; } }
    }
// Take animals off the list of the ones on their way (false: none of that kind left on it)
function farm2TakeIncoming(kind, n) {
      const X = farm2State(), q = X.incoming.find(o => o && o.kind === kind && o.qty > 0);
      if (!q) return false;
      q.qty -= n;
      X.incoming = X.incoming.filter(o => o && o.qty > 0);
      return true;
    }
// One bought cow off the trailer: bred, due in the spring (as the old parcel did it)
function farm2HaulNewCow(kind, i, qty) {
      const d = Math.floor(farmDayNow()), doy = farmDayInfo(d).doy;
      let toSpring = (92 + i * 6 - doy + DAYS_PER_YEAR) % DAYS_PER_YEAR;
      if (toSpring < 25 || toSpring > 330) toSpring = 18 + i * 9;
      const a = farm2NewAnimal(kind, { due: d + Math.min(toSpring, FARM_ANIMALS[kind].gestation - 30) });
      if (kind === 'dairy') a.calved = d - 200 - i * 20;   // second lactation, still milking
      return a;
    }
// The hens: in ten-bird crates on the trailer; he carries each crate to the run and lets them out
async function farmHaulHens(n, T) {
      const X = farm2State(), run = farm2RectWorld(FARM2_LAYOUT.run), at = { x: (run.x0 + run.x1) / 2, z: run.z0 - 0.5 }, from = { x: T.r.x + 0.8 * FARM_U, z: T.r.z };
      let left = n, trips = 0;
      while (left > 0 && trips < 8) {
        const k = Math.min(10, left);
        trips++;
        farmSay('Fetching the hens', '🐔');
        if (!(await farmGo(from, 240000)) && !(await farmGo(from, 240000))) break;
        if (typeof holdJobTool === 'function') await holdJobTool(/crate|box|basket/i, 'normal', { here: true, from: { x: T.r.x, y: getIslandGroundHeight(T.r.x, T.r.z) + 1.1, z: T.r.z } });
        farmSay('Carrying hens', '🐔', `A crate of ${k} hens out of the trailer, across the yard to the run.`);
        if (!(await farmGo(at, 240000)) && !(await farmGo(at, 240000))) break;
        const q = X.incoming.find(o => o && o.kind === 'hen' && o.qty > 0);
        if (!q) { left = 0; break; }   // (already in: a reload in the middle of the visit)
        const got = Math.min(k, q.qty);
        farm2TakeIncoming('hen', got);
        if (X.flock.since == null) X.flock.since = Math.floor(farmDayNow());
        X.flock.n += got; left -= got;
        farm2Place3D();
        // they step out of the crate where he set it down, in the run; at night (or in rain or frost) they go on
        // into the coop through the pop door
        const indoors = farm2HensIndoors();
        for (let i = X.flock.n - got; i < X.flock.n; i++) {
          const s = farm2V.sprites.get('hen' + i);
          if (!s) continue;
          s.x = at.x + (Math.random() - 0.5) * 0.6; s.z = run.z0 + 0.6 + Math.random() * 0.4; s.path.length = 0; s.pi = 0; s.area = 'run';
          s.set = true; s.lift = 0; s.way = null; s.mode = 'look'; s.t = Math.random() * 3; if (indoors && !(typeof hensLive === 'function' && hensLive())) farm2SendTo(s, 'coop');
        }
        await farmPause(1500);
      }
      if (left > 0) farmLog(`Could not get ${left} hens to the run: the driver takes their crates back and brings them on the next trip`);
      if (typeof setCarriedObject === 'function') setCarriedObject(null);
      return n - left;
    }

// --- Animals on their way, received at the farm ---------------------------------------------------------------------
// What the parcel brought was the bill of sale and the haul booking; the animals themselves go on X.incoming
function farm2Incoming() { return farm2State().incoming.filter(q => q && q.qty > 0); }
async function farm2ReceiveAnimals() {
      const X = farm2State(), inc = farm2Incoming();
      if (!inc.length) return true;
      const cattle = inc.filter(q => q.kind !== 'hen'), hens = inc.filter(q => q.kind === 'hen').reduce((s, q) => s + q.qty, 0);
      if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the livestock pen');
      farmSay('Waiting for the hauler', '🚚', `The livestock hauler is bringing ${cattle.reduce((s, q) => s + q.qty, 0)} cows${hens ? ` and ${hens} hens` : ''}. Gates open, water on.`);
      const got = await farmHaulVisit({ unload: cattle.map(q => ({ kind: q.kind, qty: q.qty })), hens });
      // (it couldn't come in without being seen: he gets on with other things, the animals stay on their way)
      if (!got) return { type: 'time', label: 'the livestock hauler (coming another time)', until: Date.now() + 10 * 60000 / farmFastK() };
      // (each animal came off the incoming list as it was delivered; whatever is still on it comes next trip)
      // settling them in: the bunk and the feeder filled on the spot, from what is here
      if (got.cattle.length && typeof farm2FeedCattle === 'function') { const r = await farm2FeedCattle(); if (r !== true) farm2Log('No feed on hand for the new cattle yet'); }
      if (got.hens && typeof farm2FeedHens === 'function') { const r = await farm2FeedHens(); if (r !== true) farm2Log('No feed on hand for the new hens yet'); }
      farm2Log(`${got.cattle.length} cattle and ${got.hens} hens arrived on the hauler`);
      return true;
    }
// Sold cattle leave on the buyer's hauler (or the abattoir's): every live departure waiting goes on this trip
async function farm2ShipDepartures() {
      const X = farm2State(), ids = X.departures.filter(q => q.why !== 'dead').map(q => q.id);
      if (!ids.length) return true;
      if (!(await farmGo(farm2PenSpot(), 240000))) return farmRouteWait('reaching the livestock pen');
      farmSay('Waiting for the hauler', '🚚', 'The hauler is coming for the animals I sold.');
      const r = await farmHaulVisit({ load: ids });
      return r ? true : { type: 'time', label: 'the hauler (coming another time)', until: Date.now() + 10 * 60000 / farmFastK() };
    }

// --- Farm supplies: unpacked at the Post Office, on the farm's books when they get there -------------------------
// Bulk loads (a tote of herbicide, diesel, propane, gravel, compost, bedding, a neighbour's hay) are delivered
// straight to the farm by whoever sells them; the rest he hauls out himself.
function farmHaulDirect(key) { const S = FARM_SUPPLIES[key]; return !S || key === 'hay_bought' || S.unit === 't' || S.unit === 'm³' || key === 'diesel' || key === 'propane'; }
function farmToHaul() { const F = farmState(); if (!F.toHaul || typeof F.toHaul !== 'object' || Array.isArray(F.toHaul)) F.toHaul = {}; return F.toHaul; }
function farmToHaulKeys() { const H = farmToHaul(); return Object.keys(H).filter(k => H[k] > 0); }
function farmPostOfficeSpot() {
      const B = typeof TOWN_BUILDINGS !== 'undefined' && TOWN_BUILDINGS.post_office;
      return B ? { x: B.x, z: B.z + B.d / 2 + 1.5 } : { x: 11, z: 6 };
    }
// By the farm truck where he has one. No vehicle drives in the town (SITE.townNoVehicles) and the Post Office's door has no room for a 14.4 u long truck: it
// stands on the shore gravel beside the vehicle yard, where it fits and turns, and he carries everything from the door to its box, piece by piece (BUG-440)
const FARM_HAUL_BY_TRUCK = true;
const FARM_HAUL_STOPS = [[28, 10], [34, 13], [40, 15], [46, 17]], FARM_HAUL_HOME = [[78, -21], [274, -25.5]];   // (home by Farm Road, as it came: straight over the land it came to the gate facing away from it)
function farmHaulStop(truck) {
      const others = (state.vehicles || []).filter(v => v.id !== truck.id && Number.isFinite(v.x));
      const q = FARM_HAUL_STOPS.find(([x, z]) => !others.some(v => Math.hypot(v.x - x, v.z - z) < 13)) || FARM_HAUL_STOPS[0];
      return { x: q[0], z: q[1] };
    }
// What he carries: a sack for each 25 kg, a box for each pack, six to a trip at the most
function farmHaulPieces(cargo) {
      const keys = Object.keys(cargo), most = Math.max(1, Math.floor(6 / Math.max(1, keys.length)));
      return keys.flatMap(k => { const S = FARM_SUPPLIES[k], one = S.unit === 'kg' ? 25 : S.per || 1, n = Math.max(1, Math.min(most, Math.ceil(cargo[k] / one))); return Array.from({ length: n }, () => (S.unit === 'kg' ? `A bag of ${S.label}` : `A box of ${S.label}`)); });
    }
// The end gate of its box (the model's ctl_endgate, on two pins at its top): up and out while he loads
function farmTruckGate(truck) { let g = null; const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[truck.id]; if (m && m.traverse) m.traverse(o => { if (o.name === 'vglb:ctl_endgate') g = o; }); return g; }
async function farmTruckGateSwing(truck, open) {
      const g = farmTruckGate(truck); if (!g || typeof keloTween !== 'function') return;
      const from = g.rotation.z, to = open ? -1.95 : 0;
      if (Math.abs(from - to) > 0.01) await keloTween(1400, k => { g.rotation.z = from + (to - from) * k; });
      g.rotation.z = to;
    }
// Where he stands behind the box, and where piece i lies in it: three beside each other, the next three on top
function farmTruckTail(truck, i = 0) {
      const h = (truck.rotY || 0) + Math.PI / 2, fx = Math.sin(h), fz = Math.cos(h), back = GRAIN_DIM.bedX * FARM_U, out = back - 1.25;
      const ground = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(truck.x + fx * back, truck.z + fz * back) : 0;
      const ahead = back + 0.4 * FARM_U, side = (i % 3 - 1) * 0.62 * FARM_U;
      return { stand: { x: truck.x + fx * out, z: truck.z + fz * out, face: h }, at: { x: truck.x + fx * ahead + fz * side, y: ground + (GRAIN_DIM.bedY + 0.13 + Math.floor(i / 3) * 0.2) * FARM_U, z: truck.z + fz * ahead - fx * side } };
    }
// Into its own bay, and square in it: it stood crosswise there, as it came
// From the gate to its place it goes between the porch and the sprayer's tongue, 6 m from one to the other: through the middle of that. Its own way cut
// close by the sprayer, and now and then it was held against it, a centimetre off, and stood there for the rest of the year
const FARM_TRUCK_BY = [29.4, 17.8];
// Left somewhere in the yard by a trip that came to nothing: he brings it home as one of the year's chores. (Not while it carries the cart or a sale is under way)
function farmTruckAstray() {
      const F = farmState(), t = farmMachineOf('truck'); if (!t || state.riding === t.id || !farmInSite(t.x, t.z, 2) || F.cartCarrier === t.id || F.cartReturn || F.truckT > 0 || (F.hitch && F.hitch.vid === t.id) || farmVehicleBlock(t)) return null;
      const s = parkingSlotsFor(vehicleTypeFor(t.name), t.name)[0]; return s && Math.hypot(t.x - s[0], t.z - s[1]) > 5 ? t : null;
    }
async function farmHaulPark(truck) {
      const [x, z, r = 0] = parkingSlotsFor(vehicleTypeFor(truck.name), truck.name)[0], h = r + Math.PI / 2;
      farmSay('Putting the grain truck away', '🚜');
      const L = farmLocalOf(truck.id === state.riding ? state.botPos.x : truck.x, truck.id === state.riding ? state.botPos.z : truck.z);
      if (farmSite().id !== 'west' && L.xm < 24 && L.dm < 20) await farmDrive(truck, farmWorld(...FARM_TRUCK_BY), 1, 120000, 1.5);
      // (left with its tail over the sprayer's drawbar, its nose to the yard: straight on out of it first. Driven off as usual it turned, and swung deeper in)
      if (farmSite().id !== 'west' && L.xm >= 24 && L.xm < 48 && L.dm > 11 && L.dm < 21 && (await farmBoard(truck)) && Math.cos(state.botRotY) < -0.8) {
        const p = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, n = 36, on = Array.from({ length: n + 1 }, (_, i) => ({ x: p.x + Math.sin(p.h) * i * 0.35, z: p.z + Math.cos(p.h) * i * 0.35, h: p.h, rev: false }));
        await farmFollow(truck, on[n], on);
      }
      let ok = await farmDrive(truck, { x, z });
      const me = state.riding === truck.id && typeof drvRiding === 'function' && drvRiding(), off = () => Math.abs(manWrap(state.botRotY - h));
      if (me && Math.hypot(state.botPos.x - x, state.botPos.z - z) < 25 && (!ok || off() > 0.12) && typeof farmShuntPath === 'function') {
        const way = (await farmShuntPath(me, { x, z }, h, 'nose')) || (await farmShuntPath(me, { x, z }, h, 'back'));
        if (way) ok = (await farmFollow(truck, { x, z }, way)) || ok;
      }
      await farmUnboard(truck);
      return ok;
    }
const farmTruckLoad = { id: null, pieces: [] };   // (what lies in the box, drawn; the books are farm.toHaul until it is all in the shed)
function farmTruckLoadClear() { farmTruckLoad.pieces.forEach(q => { if (q && q.parent) q.parent.remove(q); }); farmTruckLoad.pieces = []; }
const farmHaulSettled = () => (typeof keloHandoffSettled === 'function' ? keloHandoffSettled() : null);
async function farmHaulLoad(truck, pieces, po) {
      const drawn = typeof THREE !== 'undefined' && typeof farm2InHands === 'function' && Boolean(vehicleMeshes[truck.id]);
      farmTruckLoadClear(); farmTruckLoad.id = truck.id;
      for (let i = 0; i < pieces.length; i++) {
        if (!(await farmGo(po, 180000))) return false;
        if (!i) await farmPause(jobMinutesMs(1));   // (at the counter)
        if (drawn) { farm2InHands(pieces[i]); await farmHaulSettled(); }
        const T = farmTruckTail(truck, i);
        if (!(await (drawn ? farm2StandAt(T.stand) : farmGo(T.stand, 180000)))) { if (typeof setCarriedObject === 'function') setCarriedObject(null); return false; }
        if (!i) await farmTruckGateSwing(truck, true);
        if (drawn) { setCarriedObject(null, 0, { to: T.at, placed: q => { const m = vehicleMeshes[truck.id]; if (q && m) { m.attach(q); farmTruckLoad.pieces.push(q); } } }); await farmHaulSettled(); }
      }
      await farmTruckGateSwing(truck, false);
      return true;
    }
async function farmHaulUnload(truck, pieces, shed) {
      const drawn = typeof THREE !== 'undefined' && typeof farm2InHands === 'function' && Boolean(vehicleMeshes[truck.id]), at = { x: shed.x, z: shed.z + shed.hd + 1.2 * FARM_U };
      for (let i = pieces.length - 1; i >= 0; i--) {
        const T = farmTruckTail(truck, i);
        if (!(await (drawn ? farm2StandAt(T.stand) : farmGo(T.stand, 180000)))) return false;
        if (i === pieces.length - 1) await farmTruckGateSwing(truck, true);
        if (drawn) { const q = farmTruckLoad.pieces.pop(); if (q && q.parent) q.parent.remove(q); farm2InHands(pieces[i], T.at); await farmHaulSettled(); }
        if (!(await farmGo(at, 180000))) { if (typeof setCarriedObject === 'function') setCarriedObject(null); return false; }
        if (drawn) { setCarriedObject(null); await farmHaulSettled(); }
      }
      await farmTruckGateSwing(truck, false);
      return true;
    }
// A trip that came to nothing is tried again half an hour of his day later, not at once
let farmHaulAgainAt = 0;
function farmHaulLater(label) { farmHaulAgainAt = Date.now() + jobMinutesMs(30); return { type: 'time', label, until: farmHaulAgainAt }; }
function farmHaulWaits() { return farmToHaulKeys().length > 0 && Date.now() >= farmHaulAgainAt; }
async function farmHaulSupplies() {
      // Deliver only the quantities assigned to this trip. Parcels received
      // while he travels or unloads stay at the Post Office for the next run.
      const H = farmToHaul(), keys = farmToHaulKeys();
      const cargo = Object.fromEntries(keys.map(k => [k, H[k]]));
      if (!keys.length) return true;
      const truck = farmMachineOf('truck'), po = farmPostOfficeSpot(), shed = farmBuildingRect('shed');
      const what = keys.map(k => `${farmFmt(k, cargo[k])} of ${FARM_SUPPLIES[k].label}`);
      // (a truck that did not get there comes home, and the next trip is made on foot. farm.haulOnFoot, saved)
      const F = farmState();
      if (FARM_HAUL_BY_TRUCK && truck && !F.haulOnFoot && !farmVehicleBlock(truck)) {
        const pieces = farmHaulPieces(cargo), home = async label => { F.haulOnFoot = true; farmTruckLoadClear(); await farmHaulPark(truck); return farmHaulLater(label); };
        if (!(await farmBoard(truck))) return farmHaulLater('getting to the farm truck');
        farmSay('Driving to the Post Office', '🚚', `${what.slice(0, 3).join(', ')} to fetch for the farm.`);
        // (a step or two beside the spot is there: it stood 0.8 u from it and drove home again)
        const stop = farmHaulStop(truck), there = () => state.riding === truck.id && Math.hypot(state.botPos.x - stop.x, state.botPos.z - stop.z) < 4;
        if (!(await farmDrive(truck, stop)) && !there()) return home('getting to the Post Office');
        await farmUnboard(truck);
        farmSay('Loading farm supplies', '🚚', `At the Post Office: ${what.slice(0, 4).join(', ')}${what.length > 4 ? ` and ${what.length - 4} more` : ''} into the truck.`);
        if (!(await farmHaulLoad(truck, pieces, po))) return home('loading the farm truck');
        if (!(await farmBoard(truck))) return farmHaulLater('getting to the farm truck');
        farmSay('Driving the supplies to the farm', '🚚');
        for (const [x, z] of farmSite() && farmSite().id === 'west' ? [] : FARM_HAUL_HOME) await farmDrive(truck, { x, z }, 1, 300000, 8);
        // (its bay is right before the shed. Still in the truck, wherever it got to: on the books once it is in the shed)
        if (!(await farmHaulPark(truck))) { F.haulOnFoot = true; farmTruckLoadClear(); return farmHaulLater('getting the supplies out to the farm'); }
        farmSay('Unloading at the shed', '📦', `${what.slice(0, 3).join(', ')}${what.length > 3 ? '…' : ''} into the machine shed.`);
        if (!(await farmHaulUnload(truck, pieces, shed))) { farmTruckLoadClear(); return farmHaulLater('unloading the farm truck'); }
      } else {
        if (!(await farmGo(po, 600000))) return farmHaulLater('getting to the Post Office');
        farmSay('Carrying farm supplies', '📦', `From the Post Office: ${what.slice(0, 4).join(', ')}${what.length > 4 ? ` and ${what.length - 4} more` : ''}, out to the farm on the hand truck.`);
        if (typeof holdJobTool === 'function') await holdJobTool(/box|crate|bag/i, 'normal', { here: true });
        await farmPause(jobMinutesMs(1 + keys.length / 2));
        const ok = await farmGo({ x: shed.x, z: shed.z + shed.hd + 2 * FARM_U }, 600000);
        if (typeof setCarriedObject === 'function') setCarriedObject(null);
        if (!ok) return farmHaulLater('getting the supplies out to the farm');
        delete F.haulOnFoot;
        farmSay('Unloading at the shed', '📦', `${what.slice(0, 3).join(', ')}${what.length > 3 ? '…' : ''} into the machine shed.`);
        await farmPause(jobMinutesMs(1 + keys.length));
      }
      keys.forEach(k => {
        const delivered = Math.min(cargo[k], H[k] || 0);
        if (delivered > 0) farmAdd(k, delivered);
        const left = Math.round(((H[k] || 0) - delivered) * 100) / 100;
        if (left > 0) H[k] = left;
        else delete H[k];
      });
      farmLog(`Hauled out to the farm: ${what.slice(0, 3).join(', ')}`);
      return true;
    }
// Stage 1 has no chore list of its own for this: when he is free, he goes and gets them
function farmHaulSuppliesTick() {
      if (!farmHaulWaits() || farmBusy || typeof keloIsFree !== 'function' || !keloIsFree()) return;
      if (typeof farm2Started === 'function' && farm2Started()) return;   // (the mixed farm's chore list does it)
      farmBusy = 'supplies'; state.isPracticing = true;
      farmHaulSupplies().catch(e => { farmHaulLater(''); console.warn('farm supplies', e); }).finally(async () => { farmBusy = null; state.isPracticing = false; if (state.riding) await farmUnboard(state.vehicles.find(x => x.id === state.riding)); });
    }

// --- Big machines he ordered (BUG-446) ------------------------------------------------------------------------------
// The tractor, the combine, the grain truck, the bulldozer... stood there from one frame to the next, the dump truck 18 u from him. Now a machine the size of
// a truck is his at once, but it is set down in its place only while nobody looks there and he is not near: the dealer brought it. state.arrivals, saved
const HEAVY_ARRIVAL = new Set(['farmtractor', 'farmbigtractor', 'farmcompact', 'combine', 'graintruck', 'truck', 'excavator', 'dozer', 'grader', 'mixer', 'paver', 'soilroller', 'tandemroller', 'wrecker']);
const HEAVY_ARRIVAL_FAR = 45;   // u from him, about 28 m
function heavyArrivalSeen(name, type) {
      if (!farmHaulSee || typeof camera === 'undefined' || !camera) return false;
      const [x, z] = pickFreeParkingSlot(parkingSlotsFor(type, name), type, name), p = state.botPos;
      return !farmHaulBoxUnseen([{ x: x - 5, z: z - 5 }, { x: x + 5, z: z + 5 }], 3, 6, true) || Boolean(p && Math.hypot(p.x - x, p.z - z) < HEAVY_ARRIVAL_FAR);
    }
// (in the place of registerVehicle where something he ordered is delivered: js/agent.js, js/farm.js, js/roadworks.js)
function vehicleArrives(name) {
      const type = vehicleTypeFor(name);
      if (!type || !HEAVY_ARRIVAL.has(type.kind) || !heavyArrivalSeen(name, type)) return registerVehicle(name);
      (Array.isArray(state.arrivals) ? state.arrivals : (state.arrivals = [])).push(name);
      return null;
    }
function heavyArrivalsDue() { return Array.isArray(state.arrivals) && state.arrivals.length > 0; }
function heavyArrivalTick() {
      const L = state.arrivals; if (!Array.isArray(L) || !L.length) return;
      const i = L.findIndex(n => { const t = vehicleTypeFor(n); return !t || !heavyArrivalSeen(n, t); });
      if (i < 0) return;
      const [name] = L.splice(i, 1);
      if (registerVehicle(name) && typeof showToast === 'function') showToast(`🚚 Delivered: ${name.replace(/^(an?|the)\s+/i, '')}. It stands in its place.`);
      savePersistentBrainState();
    }

// --- The dead: collected by the deadstock truck while that part of the farm is out of view -------------------------
function farmHaulDeadstockTick() {
      if (typeof farm2Started !== 'function' || !farm2Started()) return;
      const X = farm2State(), d = Math.floor(farmDayNow());
      const dead = X.departures.filter(q => q.why === 'dead');
      dead.forEach(q => {
        const s = typeof farm2V !== 'undefined' ? farm2V.sprites.get(q.id) : null;
        if (s && !farmHaulUnseen(s)) return;
        X.departures = X.departures.filter(o => o.id !== q.id);
        if (s) farm2V.sprites.delete(q.id);
        farmLog(`The deadstock truck collected ${q.name}`);
      });
      // a sale whose hauler never came (an old save): the buyer collected while no one was watching
      X.departures.filter(q => q.why !== 'dead' && d - q.day > 3).forEach(q => {
        const s = typeof farm2V !== 'undefined' ? farm2V.sprites.get(q.id) : null;
        if (s && !farmHaulUnseen(s)) return;
        X.departures = X.departures.filter(o => o.id !== q.id);
        if (s) farm2V.sprites.delete(q.id);
      });
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    try {
      const tick = () => { try { farmHaulSuppliesTick(); farmHaulDeadstockTick(); heavyArrivalTick(); } catch (e) { console.warn('farm haul tick', e); } };
      if (typeof perfEvery === 'function') perfEvery(5000, tick); else setInterval(tick, 5000);
    } catch (e) { console.warn('farm haul init', e); }
  }, 1200);
});
