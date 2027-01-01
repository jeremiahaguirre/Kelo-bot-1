// Kelo-bot-1 — js/trackservice.js
// Loaded after js/oilchange.js. Tracked machines (excavator, bulldozer) in the garage hall. They have no wheels: no column lift takes
// them and there is no tire to change. They stand on the floor of bay 2, blade or bucket let down onto it before he gets out.
//   hydraulics  (trucks on their lift too) the tank drained at its valve into the pan on wheels, a new return filter, a new O-ring in the leaking line, fresh oil from its own dolly
//               (js/oilchange.js with oilJob.hyd), and every cylinder run end to end from the seat before he drives out
//   'tires'     the tracks: a worn shoe off at the back of the track (four bolts, the impact wrench), the new one on, then the
//               track's tension with the grease gun at its adjuster
// Lengths are units (1.6 a metre) unless they say metres.
const TRACK_SHOE = { excavator: 0.45, dozer: 0.61 };   // metres wide: about 9 and 16 kg, he carries them in his hands

// --- Blade, boom and bucket -----------------------------------------------------------------------------------
// [boom, stick, bucket] or [blade]. work: as it stands outside; travel: clear of the floor and under the door (6.2); ground: resting on the floor
const TRACK_POSE = {
  excavator: { parts: ['boom', 'stick', 'bucket'], work: [0.75, -1.55, 0.35], travel: [0.5, -2.3, 0.35], ground: [0.4, -2.3, 0.35], up: [0.58, -2.1, 0.9] },
  dozer: { parts: ['blade'], work: [0.12], travel: [0.12], ground: [0], up: [0.3] },
  truck: { parts: ['bed'], travel: [0], up: [0.6] }   // (its tipping box: only for the air in its cylinders, out on the yard)
};
function trackPoseNow(v) { const T = TRACK_POSE[v.kind], u = vehicleMeshes[v.id] && vehicleMeshes[v.id].userData; return T && u && T.parts.every(k => u[k]) ? T.parts.map(k => u[k].rotation.z) : null; }
function trackPoseSet(mesh, kind, a) { const T = TRACK_POSE[kind]; if (T && a) T.parts.forEach((k, i) => { if (mesh.userData[k]) mesh.userData[k].rotation.z = a[i]; }); }
// Moved by its levers, he in the seat (kept on the trip, so a machine drawn anew in mid job stands the same)
async function trackPoseGo(v, to, ms = 1800) {
      const from = trackPoseNow(v);
      if (!from || !to) return;
      const T = TRACK_POSE[v.kind], a = Array.isArray(to) ? to : T[to];
      if (Math.max(...a.map((x, i) => Math.abs(x - from[i]))) < 0.005) { wnTrip.implement = a; return; }
      await wnAnimate(ms, k => { const e = k * k * (3 - 2 * k); wnTrip.implement = a.map((x, i) => from[i] + (x - from[i]) * e); if (vehicleMeshes[v.id]) trackPoseSet(vehicleMeshes[v.id], v.kind, wnTrip.implement); });
    }
// The air out of the cylinders: each one end to end, twice
async function trackBleed(v) {
      if (!trackPoseNow(v)) return;
      state.moodTitle = 'Running every cylinder end to end';
      state.speechBubble = 'Up, down, out, in, to push the last of the air back to the tank. Smooth, no judder.';
      if (typeof renderAllUI === 'function') renderAllUI();
      for (let i = 0; i < 2; i++) { await trackPoseGo(v, 'up', 2200); await trackPoseGo(v, 'travel', 2200); }
    }
// One left in the hall in mid job stands with it down, also when the game is loaded again
const trackBaseRender = renderVehicles3D;
renderVehicles3D = function () {
  trackBaseRender();
  for (const v of state.vehicles || []) {
    const mesh = v.hallStay && TRACK_POSE[v.kind] && TRACK_POSE[v.kind].ground && !wnTrip.active && vehicleMeshes[v.id];
    if (mesh && !mesh.userData.trackDown) { mesh.userData.trackDown = true; trackPoseSet(mesh, v.kind, TRACK_POSE[v.kind].ground); }
  }
};
// (js/garagehall.js hallVehicleParts: a machine drawn anew)
const trackBaseParts = hallVehicleParts;
hallVehicleParts = function (mesh) {
  trackBaseParts(mesh);
  if (wnTrip.implement && wnTrip.vehicle) trackPoseSet(mesh, wnTrip.vehicle.kind, wnTrip.implement);
  if (trackJob && trackJob.on && trackJob.on.parent !== mesh && vehicleMeshes[trackJob.v.id] === mesh) mesh.add(trackJob.on);
};

// --- Hydraulics: what is not in the oil change -----------------------------------------------------------------
// The leaking line at the tank: its fitting (its hexagon turns, the hose moves with it) and the worn ring in it
function hydLineMake(g, S, side) {
      const J = oilJob, L = S.line;
      // (its port on the tank)
      if (side) mmBox(g, 0.03, 0.16, 0.16, 'dark', L.x + 0.005, L.y - 0.08, L.z);
      else mmBox(g, 0.16, OIL_UNDER_Y + (S.gap || 0) + 0.03 - L.y - 0.05, 0.16, 'castIron', L.x, L.y + 0.05, L.z);
      const nut = J.nut = oilGroup(g, side ? L.x - 0.06 : L.x, L.y, L.z);
      if (side) nut.rotation.z = -Math.PI / 2;
      const hex = J.hex = oilGroup(nut); mmCyl(hex, 0.034, 0.034, 'chrome', 0, 0, 0); mmCyl(hex, 0.018, 0.05, 'steel', 0, 0.034, 0);
      mmRod(nut, [0, 0, 0], [0, -0.09, -0.12], 0.018, 'black'); mmRod(nut, [0, -0.09, -0.12], [0, 0.5, -0.42], 0.018, 'black');
      J.ring = oilGroup(nut, 0, 0.086, 0); J.ring.scale.setScalar(OIL_U); J.ring.add(oilRing()); J.ring.visible = false;
      J.nut0 = nut.position.clone();
    }
// Its fitting off with the wrench, the worn O-ring out, a new one from the tin on the pan's grate, oiled, and tight again: 5 game
// minutes (4 on a machine on the floor)
async function hydSeals(ctx) {
      const J = oilJob, S = J.S, K = oilKit, side = S.mode === 'floor', C = oilWorld(S.line), nut = J.nut, ring = J.ring, ax = side ? 'x' : 'y', f = side ? 0.8 : 1;
      if (J.done.seals) return;
      if (side) C.x -= 0.06;
      // (a: how far out, t: turned)
      const at = (a, t) => { nut.position.copy(J.nut0); nut.position[ax] -= 0.13 * a; J.hex.rotation.y = -t; };
      const v3 = new THREE.Vector3(), hexAt = () => { J.hex.updateWorldMatrix(true, false); return J.hex.localToWorld(v3.set(0, 0.01, 0)); }, ringAt = () => ring.getWorldPosition(v3), up = new THREE.Vector3();
      const lies = n => () => { n.updateWorldMatrix(true, false); return { p: n.getWorldPosition(new THREE.Vector3()), q: n.getWorldQuaternion(new THREE.Quaternion()) }; };
      // (under a lift the line is at his own left, he looks straight on; at a side he is half side-on: js/oilchange.js oilAhead)
      const left = !side, to = () => oilAhead(S), reach = get => oilReach(get, null, Infinity, left);
      const hand = async (get, fn) => { const free = await reach(get); try { await oilHandsThere(null, get); await fn(); } finally { free(); } };
      const wrench = (title, min, strokes, turned, say) => oilWithTool(ctx, 'wrench', [0, 0.05, 0], to, async g => {
        const w = q => oilWrenchAt(turned ? 1 - q : q, strokes, side, C, 0.30 * OIL_U, left ? -0.5 : 0.5);
        await oilEase(g, () => w(0), 1100);
        await oilStep(ctx, title, min * f, k => { const T = w(k * 0.999); oilSet(g, T.p, T.q); if (!turned) at(0.2 * k, T.turned * 4); }, say);
      }, left);
      const z = side ? S.line.z + 0.2 : S.stand.z;   // (at a side a step along to it)
      await oilBackTo(ctx, z);
      await garageTurnTo(to());
      await wrench('Wrench on the leaking fitting', 0.6, 5, false, 'No pressure left in the line. This is the one that weeps.');
      await garageTurnTo(to());
      await hand(hexAt, () => oilStep(ctx, 'The fitting apart by hand', 0.5, k => { at(0.2 + 0.8 * k, 4 + 8 * Math.min(1, k * 1.6)); ring.visible = true; }, 'And there it is: an O-ring gone flat and hard.'));
      // (the worn ring out of it, laid on the old filter: it goes to the drum with it)
      await hand(ringAt, async () => {
        await oilStep(ctx, 'The worn O-ring out', 0.4, null, 'Hooked out with a fingertip, the groove wiped clean.');
        await oilTurnWith(ring, lies(K.ringOld)().p, [0, 0, 0]);
        await oilEase(ring, lies(K.ringOld), 1300);
        K.ringOld.visible = true; ring.visible = false;
        await ctx.wait(150);
      });
      await oilBackTo(ctx, z); await oilLook(lies(K.ringNew)().p);
      const home = { p: new THREE.Vector3(0, 0.086, 0), q: new THREE.Quaternion() }, seat = () => { nut.updateWorldMatrix(true, false); return { p: nut.localToWorld(home.p.clone()), q: nut.getWorldQuaternion(new THREE.Quaternion()) }; };
      const tinAt = () => K.ringNew.getWorldPosition(up);
      let free = await reach(tinAt);
      try {
        await oilHandsThere(null, tinAt, 2600);
        const T = lies(K.ringNew)(); oilSet(ring, T.p, T.q); ring.visible = true; K.ringNew.visible = false; free();
        free = await reach(ringAt);
        await oilTurnWith(ring, to(), [0, 0, 0]);
        const front = () => { const T = seat(); T.p.add(side ? new THREE.Vector3(-0.2, 0.02, 0) : new THREE.Vector3(0, -0.3, 0.16)); return T; };
        await oilEase(ring, front, 1200, 0);
        await oilStep(ctx, 'A smear of clean oil on the new O-ring', 1, null, 'Dry, it would roll and tear as the fitting goes tight.');
        await oilEase(ring, seat, 1000, 0);
      } finally { free(); }
      await hand(hexAt, () => oilStep(ctx, 'The fitting together again by hand', 1.6, k => at(1 - k, 12 * (1 - k)), 'By hand till it seats: no thread crossed.'));
      ring.visible = false;
      await oilBackTo(ctx, z); await garageTurnTo(to());
      await wrench('The fitting tight', 0.9, 4, true, 'Tight, then a wipe with the rag: the next drop would show.');
      oilMark(J.v, 'seals');
    }
// The level gauge on a vehicle's hydraulic tank, where its file has one (tools/blender/vehicles/dumptruck.py: ctl_hydoil, mark_hydglass, ctl_hydcap, mark_hydfill):
// a place on it in the world, or null
function hydTank(v) {
      const mesh = vehicleMeshes[v.id]; if (!mesh) return null;
      let r = mesh.userData.hydTank; if (r && r.parent) return r;
      r = null; mesh.traverse(o => { if (!r && o.userData.anchors && o.userData.anchors.hydglass && o.userData.controls && o.userData.controls.hydoil) r = o; });
      return (mesh.userData.hydTank = r);
    }
function hydAt(v, name, out = new THREE.Vector3()) { const r = hydTank(v); if (!r || !r.userData.anchors[name]) return null; r.updateWorldMatrix(true, false); return r.localToWorld(out.copy(r.userData.anchors[name])); }
// Where he stands to fill a tank with a filler and a gauge of its own and to read it, whichever side of the machine they are on (mark_hydout: a metre out from the glass; the dump truck's has none, its
// places are js/oilchange.js oilSpec's): the excavator's and the grader's right side, the bulldozer's back, the tow truck's left. n: the way out, t: along it, as -x and +z are at the west side
function hydPlaces(v, S) {
      const mesh = vehicleMeshes[v.id], g = hydAt(v, 'hydglass'), o = hydAt(v, 'hydout'), f = hydAt(v, 'hydfill'); if (!mesh || !g || !o || !f) return;
      const G = wnBuilt.hall.position, n = o.sub(g).setY(0).normalize(), t = new THREE.Vector3(n.z, 0, -n.x), back = n.clone().negate();
      // (how far out from p its side comes, a along it, at these heights)
      const out = (p, along, ys) => Math.max(...along.flatMap(a => ys.map(y => { const h = oilRay(mesh, new THREE.Vector3(p.x + n.x * 4 + t.x * a, mesh.position.y + y, p.z + n.z * 4 + t.z * a), back, 6); return h ? 4 - h.distance : -Infinity; })));
      const at = (p, d, a) => ({ x: p.x - G.x + n.x * d + t.x * a, z: p.z - G.z + n.z * d + t.z * a }), head = [1.5, 1.7, 1.9, 2.1, 2.3, 2.6], low = [0.3, 0.6, 0.9, 1.2], near = [-0.4, 0, 0.4];
      const over = out(g, near, head), d = Math.max(0.55, Math.min(0.9, over + 0.62), out(g, near, low) + 0.36), e = Math.max(out(f, near, [0.3, 0.6, 1, 1.35, 1.7]) + 0.62, 0.55), by = Math.max(e + 0.15, out(f, [OIL_DOLLY_BY - 0.45, OIL_DOLLY_BY, OIL_DOLLY_BY + 0.45], [0.2, 0.5, 1, 1.35]) + 0.45);
      S.look = { ...at(g, d, 0.2), n, t }; S.lookWall = { from: { x: S.look.x + G.x, z: S.look.z + G.z }, d: back, ahead: d - over - 0.06, low: Infinity };
      S.tank = { ...at(f, e, 0), by: { ...at(f, by, OIL_DOLLY_BY), h: Math.atan2(n.x, n.z) } };
    }
// How full the tank is: what the job has drained and filled, and between jobs lower with every litre the leaking line has lost (an oil check at 80 % wear: six tenths)
function hydLevelOf(v) {
      const s = maintService(v), had = Number.isFinite(s.hydLevel) ? s.hydLevel : 1, D = v.hydDone;
      return (D && (D.drained || D.filled)) || (typeof oilJob !== 'undefined' && oilJob && oilJob.hyd && oilJob.v === v) ? had : Math.min(had > 0 ? had : 1, 1 - 0.5 * Math.max(0, Math.min(1, (s.hydraulics - 15) / 80)));
    }
// (how much of the glass that is: a little over its middle when the tank is right, low in it at half, nothing under three tenths)
const hydGlassAt = l => (l >= 0.5 ? 0.08 + (l - 0.5) * 1.08 : Math.max(0, 0.08 - (0.5 - l) * 0.4));
function hydGlassSet(v) {
      const r = hydTank(v); if (!r) return;
      const o = r.userData.controls.hydoil, k = hydGlassAt(hydLevelOf(v)); if (o.userData.hydAt === k) return;
      o.userData.hydAt = k; o.visible = k > 0.004; o.scale.y = o.scale.x * Math.max(0.004, k);
    }
const HYD_GAUGES = new Set(['truck', 'excavator', 'dozer', 'grader', 'wrecker']);
let hydGlassNext = 0;   // (twice a second)
function hydGlassTick() { const now = performance.now(); if (now < hydGlassNext) return; hydGlassNext = now + 500; for (const v of state.vehicles || []) if (v && HYD_GAUGES.has(v.kind) && vehicleMeshes[v.id]) hydGlassSet(v); }
if (typeof updateVehicles === 'function') { const hydBaseFrame = updateVehicles; updateVehicles = function (t) { hydBaseFrame(t); hydGlassTick(); }; }
// Its filler cap up on its hinge or down again, by his hand
async function hydCap(ctx, v, open, hand) {
      const r = hydTank(v), c = r && r.userData.controls.hydcap; if (!c || Boolean(c.userData.hydOpen) === open) return;
      const w = new THREE.Vector3(), get = () => { c.updateWorldMatrix(true, false); return c.localToWorld(w.set(0, -0.055, -0.075)); }, turn = k => { c.quaternion.copy(c.userData.restQuaternion).multiply(_hydQ.setFromAxisAngle(_hydX, 1.9 * k)); };
      await hand(get, () => wsAnimate(500, k => turn(smoothstep(open ? k : 1 - k))));
      turn(open ? 1 : 0); c.userData.hydOpen = open;
    }
const _hydQ = new THREE.Quaternion(), _hydX = new THREE.Vector3(1, 0, 0);
async function hydCheck(ctx, stand) {
      const v = oilJob.v, s = maintService(v);
      if (stand) await ctx.walk(stand.x, stand.z);
      const S = oilJob.S, G = wnBuilt.hall.position, gauge = hydAt(v, 'hydglass'), glass = gauge || S.glass && new THREE.Vector3(G.x + S.glass.x, G.y + HALL_FLOOR_Y + S.glass.y, G.z + S.glass.z);
      const say = TRACK_POSE[v.kind] ? 'Oil up to the middle of the glass. The air comes out when I run the cylinders.' : 'Oil up to the middle of the glass, and no foam in it.';
      if (S.look && glass) {
        // (half side-on beside the tank, the glass wiped with the hand on that side: square to it he stood off for the bed over it, both hands in the air)
        const n = S.look.n || new THREE.Vector3(-1, 0, 0), a = S.look.t || new THREE.Vector3(0, 0, 1), c = Math.sin(OIL_SIDE_ON), b = Math.cos(OIL_SIDE_ON);   // (n: out from the glass, a: along its side)
        await ctx.walk(S.look.x, S.look.z); await garageTurnTo(new THREE.Vector3(indoorTrip.pos.x - n.x * c + a.x * b, 0, indoorTrip.pos.z - n.z * c + a.z * b));
        const t = keloClock(), w = new THREE.Vector3(), get = () => w.set(glass.x + 0.03 * n.x, glass.y + 0.05 * Math.sin(t() / 350), glass.z + 0.03 * n.z); get.n = () => n.clone();
        // (wiped up and down, then his hand lies on the tank beside it and he reads it: under his palm it was not to be seen; his face to the glass all the while)
        let aside = 0; const rub = get, lie = gauge ? Object.assign(() => { rub(); w.y += (S.look.n ? -0.27 : -0.1) * aside + (1 - aside) * 0.07 * Math.sin(t() / 350); w.addScaledVector(a, (S.look.n ? -0.12 : -0.28) * aside); return w; }, { n: get.n }) : get;
        if (S.lookWall) garageWall = S.lookWall;
        const free = await oilReach(lie), pose = indoorTrip.pose; if (gauge) indoorTrip.pose = () => { pose(); hydEyes(glass); };
        try { await oilHandsThere(null, lie); await oilStep(ctx, 'Reading the sight glass', S.mode === 'floor' ? 0.5 : 1, k => { aside = smoothstep(Math.max(0, Math.min(1, (k - 0.35) / 0.12))); }, say); } finally { free(); if (S.lookWall) garageWall = null; }
      } else await garageStep(ctx, () => glass || garageCarSide(1.3), 'Reading the sight glass', jobMinutesMs(oilJob.S.mode === 'floor' ? 0.5 : 1), null, say);
      s.hydLevel = 1;
      maintNote('hydraulic-service', { id: v.id, litres: OIL_HYD_L });
    }

// His face to a point: what his neck can turn of it
function hydEyes(p) {
      keloHead.parent.updateWorldMatrix(true, false); const q = keloHead.parent.worldToLocal(_hydP.copy(p)).sub(keloHead.position); q.y -= 0.42;   // (0.42: his eyes over his neck)
      keloHead.rotation.y = Math.max(-1.05, Math.min(1.05, Math.atan2(q.x, q.z))); keloHead.rotation.x = Math.max(-0.5, Math.min(0.6, Math.atan2(-q.y, Math.hypot(q.x, q.z))));
    }
const _hydP = new THREE.Vector3();

// --- The tracks ------------------------------------------------------------------------------------------------
let trackKit = null;           // on the oil shelf's lowest board: { shoe, scrap, gun }
let trackJob = null;           // { v, at, on, floorNew, floorOld }
// A steel shoe on edge, metres, its width along x, its grousers toward +z
function trackShoeMake(w, worn = false) {
      const g = new THREE.Group(), k = worn ? 0.45 : 1, one = w > 0.5;
      mmBox(g, w, 0.17, 0.014, worn ? 'castIron' : 'steel', 0, 0, 0, { centre: true });
      (one ? [0.06] : [0.065, 0, -0.065]).forEach(y => mmBox(g, w, 0.014, (one ? 0.05 : 0.024) * k, worn ? 'castIron' : 'steel', 0, y, 0.007 + (one ? 0.025 : 0.012) * k, { centre: true }));
      [-0.07, 0.07].forEach(x => [-0.025, 0.03].forEach(y => mmCyl(g, 0.011, 0.008, 'dark', x, y, 0.011, { axis: 'z' })));
      return g;
    }
// A lever grease gun, metres, along x, its nozzle toward +x
function trackGunMake() {
      const g = new THREE.Group();
      mmCyl(g, 0.028, 0.26, 'red', -0.02, 0.03, 0, { axis: 'x' }); mmCyl(g, 0.03, 0.05, 'dark', 0.13, 0.03, 0, { axis: 'x' });
      mmRod(g, [0.15, 0.03, 0], [0.3, 0.02, 0], 0.006, 'steel'); mmCyl(g, 0.009, 0.03, 'chrome', 0.305, 0.02, 0, { axis: 'x' });
      mmRod(g, [0.13, 0.06, 0], [-0.1, 0.085, 0], 0.007, 'steel');
      return g;
    }
// On the lowest board of the oil shelf, there from the moment the oil things are
function trackKitMake(K) {
      const S = OIL_HOME.shelf, put = (x, y, z) => { const g = oilGroup(K.root, S.x + x, y, S.z + z); g.scale.setScalar(OIL_U); return g; };
      const T = { shoes: {}, scrap: {} };
      // (the board's top at 0.465; the shoe stands on its edge, its width along the shelf)
      for (const [kind, w] of Object.entries(TRACK_SHOE)) {
        for (const [set, worn] of [[T.shoes, false], [T.scrap, true]]) { const g = put(-0.08, 0.47 + 0.085 * OIL_U, -0.35); const turn = oilGroup(g); turn.rotation.y = Math.PI / 2; turn.add(trackShoeMake(w, worn)); g.visible = false; set[kind] = g; }
      }
      T.gun = put(0.13, 0.47, 0.56); T.gun.rotation.y = Math.PI / 2; T.gun.add(trackGunMake());
      T.shoes.dozer.visible = true;
      [T.gun, ...Object.values(T.shoes), ...Object.values(T.scrap)].forEach(g => wsMergeStatic(g, new Set(), [], 2));
      return T;
    }
const trackBaseKitMake = oilKitMake;
oilKitMake = async function () { const K = await trackBaseKitMake(); if (K) trackKit = trackKitMake(K); return K; };

// Where the shoe comes off: the back of the track on the west side, where it goes up round its wheel (hall-local)
function trackShoeAt(v) {
      const mesh = vehicleMeshes[v.id], spot = hallLiftSpot('floor'), G = wnBuilt.hall.position, F = G.y + HALL_FLOOR_Y, s = vehicleSizeOf(v), half = s ? Math.max(s.x, s.z) / 2 + 1 : 7;
      if (!mesh) return null;
      mesh.updateMatrixWorld(true);
      let best = null;
      for (const y of [0.5, 0.62, 0.75]) {
        const row = [];
        for (let x = 0.7; x <= 2.4; x += 0.1) { const h = oilRay(mesh, new THREE.Vector3(G.x + spot.x - x, F + y, G.z + spot.z + half), new THREE.Vector3(0, 0, -1), half + 1); row.push(h ? { x: spot.x - x, y, z: h.point.z - G.z } : null); }
        const far = Math.max(...row.map(q => q ? q.z : -99)), at = row.filter(q => q && far - q.z < 0.12);
        if (at.length && (!best || far > best.z + 0.02)) best = { x: (at[0].x + at[at.length - 1].x) / 2, y, z: far };
      }
      return best;
    }
function trackBegin(v) {
      if (trackJob && trackJob.v === v) return trackJob;
      oilStillOff();
      const at = trackKit && trackShoeAt(v), mesh = vehicleMeshes[v.id];
      if (!at) return null;
      const w = TRACK_SHOE[v.kind], G = wnBuilt.hall.position, F = G.y + HALL_FLOOR_Y, room = oilKit.root, J = trackJob = { v, at, w, done: v.trackDone || (v.trackDone = {}) };
      // (on the machine: the worn shoe where he takes it off, the new one after)
      J.on = new THREE.Group(); J.on.userData.oilRig = true;
      J.old = oilGroup(J.on); J.old.add(trackShoeMake(w, true)); J.fresh = oilGroup(J.on); J.fresh.add(trackShoeMake(w));
      J.on.scale.setScalar(OIL_U); J.on.position.set(G.x + at.x, F + at.y, G.z + at.z + 0.012); scene.add(J.on); J.on.updateMatrixWorld(true); mesh.attach(J.on);
      J.old.visible = !J.done.shoe; J.fresh.visible = Boolean(J.done.shoe);
      // (laid on the floor behind it, one each side of him)
      const down = (dx, worn) => { const g = oilGroup(room, at.x + dx, 0.085 * OIL_U, at.z + 1.0); g.scale.setScalar(OIL_U); g.add(trackShoeMake(w, worn)); g.visible = false; return g; };
      J.floorNew = down(-1.0, false); J.floorOld = down(1.0, true);
      Object.keys(TRACK_SHOE).forEach(k => { trackKit.shoes[k].visible = k === v.kind && !J.done.shoe; trackKit.scrap[k].visible = false; });
      J.stand = { x: at.x, z: at.z + 0.62 };
      return J;
    }
function trackEnd() {
      const J = trackJob;
      if (!J) return;
      trackJob = null;
      [J.on, J.floorNew, J.floorOld].forEach(o => { if (o.parent) o.parent.remove(o); o.traverse(c => { if (c.geometry && !c.userData.sharedGeometry) c.geometry.dispose(); }); });
    }
const trackShoePoint = Object.assign(() => (trackJob ? oilWorld(trackJob.at) : null), { still: true, ahead: true });
// A tool from its place to the work and back: his right hand a tool's length short of the point, the left behind it
async function trackTool(ctx, node, home, stand, point, title, ms, speech, anim = null) {
      const look = new THREE.Vector3(), wrench = node.name === 'impact' || Boolean(ctx.model && ctx.model.userData.impact === node);
      await ctx.walk(home.x, home.z);
      await garageTurnTo(node.getWorldPosition(look));
      const low = node === trackKit.gun ? { squat: 0.1, step: 0.8 } : null;   // (the grease gun lies on the lowest board too)
      if (!(await garageTake(node, node, ctx, wrench ? { fist: GARAGE_WRENCH } : low))) return false;
      await ctx.walk(stand.x, stand.z);
      const p = point();
      if (p) {
        await garageTurnTo(p);
        const pos = indoorTrip.pos, l = new THREE.Vector3(), r = new THREE.Vector3(), ran = keloClock(), pose = () => reachPose(p.y - pos.y, Math.hypot(p.x - pos.x, p.z - pos.z) - 0.2);
        if (!wrench) garageWall = garageAhead(p); indoorTrip.pose = pose; await ctx.wait(650);
        const free = wshHands(() => { if (wrench) return garageWrenchHands(p, l, r, ran() / 1000); const f = indoorTrip.rotY, fx = Math.sin(f), fz = Math.cos(f), j = 0.01 * Math.sin(ran() / 1000 * 30); r.set(p.x - fx * (0.26 + j), p.y, p.z - fz * (0.26 + j)); l.set(p.x - fx * 0.34 + fz * 0.12, p.y + 0.02, p.z - fz * 0.34 - fx * 0.12); return { l, r }; });
        try { await machineStep({ ...ctx, work: () => { indoorTrip.pose = pose; } }, title, ms, anim, speech); } finally { free(); garageWall = null; indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
      }
      await ctx.walk(home.x, home.z);
      await garageSetDown(node, ctx, low);
      return Boolean(p) && indoorTrip.active;
    }
// The shoes changed over: the new one from the shelf laid ready, the worn one off, the new one on, the old one to the shelf
async function trackShoeSwap(ctx) {
      const J = trackJob, S = OIL_HOME.shelf, shelf = { x: S.x + 0.85, z: S.z - 0.35 }, v = J.v, near = async () => { await ctx.walk(J.stand.x, J.stand.z + 0.35); };
      if (J.done.shoe) return true;
      const fresh = trackKit.shoes[v.kind];
      await ctx.walk(shelf.x, shelf.z); ctx.say('A new track shoe off the shelf', `${v.kind === 'dozer' ? 'Sixteen' : 'Nine'} kilos of hardened steel. Back straight.`);
      if (!(await garageTake(fresh, fresh, ctx, { squat: 0.1, step: 0.8 }))) return false;   // (down on his knees to the lowest board: bent over to it his head was in the filters on the one above)
      await ctx.walk(J.floorNew.position.x, J.stand.z + 0.95); await garageSetDown(J.floorNew, ctx);
      await near(); ctx.say('The worn shoe off its link', 'Its edge is worn down to a third. No bite left.');
      if (!(await garageTake(J.old, J.old, ctx, v.kind === 'dozer' ? { step: 0.75 } : null))) return false;   // (the bulldozer's tank comes out over its track there: no closer, 17 cm of it was in his head)
      await ctx.walk(J.floorOld.position.x, J.stand.z + 0.95); await garageSetDown(J.floorOld, ctx);
      await ctx.walk(J.floorNew.position.x, J.stand.z + 0.95);
      if (!(await garageTake(J.floorNew, J.floorNew, ctx))) return false;
      await near(); ctx.say('The new shoe on the link'); await garageSetDown(J.fresh, ctx);
      J.done.shoe = 1;
      await garageStep(ctx, trackShoePoint, 'Four new bolts in by hand', jobMinutesMs(1.5), null, 'A drop of oil on the threads, all four started by hand before the wrench.');
      await ctx.walk(J.floorOld.position.x, J.stand.z + 0.95);
      if (!(await garageTake(J.floorOld, J.floorOld, ctx))) return false;
      await ctx.walk(shelf.x, shelf.z); await garageSetDown(trackKit.scrap[v.kind], ctx, { squat: 0.1, step: 0.8 });
      return indoorTrip.active;
    }
// The job's stops (js/garage.js plan), as many as a tire change has, so a saved step number still finds one
function trackStops(v, at, side) {
      const wrench = (title, ms, say) => async ctx => {
        const J = trackBegin(v);
        if (!J) return false;
        const st = machineStand(ctx.def), ok = await trackTool(ctx, ctx.model.userData.impact, st, J.stand, trackShoePoint, title, ms, say);
        machineSkill('airtools', 2);
        return ok;
      };
      at('compressor', null, async ctx => {
        const u = ctx.model.userData;
        useWorkshopSupply('airToolOil', 1, 'Air tools');
        await garageStep(ctx, () => garageNear(ctx.model), 'Starting the compressor', 2200, (k, t) => { u.fan.rotation.y = t * 30; if (u.gauge) u.gauge.rotation.z = -k * 2; }, 'Tank up to 175 psi. A few drops of air tool oil in the wrench.');
        machineSkill('compressor', 2);
        return true;
      });
      at('airtools', null, async ctx => (v.trackDone && v.trackDone.shoe ? Boolean(trackBegin(v)) : wrench('Shoe bolts off with the impact wrench', jobMinutesMs(1.5), 'Brrrrt! Four bolts, rusted in solid.')(ctx)));
      at('garage', null, async ctx => (trackBegin(v) ? trackShoeSwap(ctx) : false));
      at('airtools', null, wrench('Shoe bolts tight, then a third of a turn', jobMinutesMs(1.5), 'Tight all round, then each one a third of a turn more.'));
      at('garage', side, async ctx => {
        if (!trackBegin(v)) return false;
        const S = OIL_HOME.shelf, J = trackJob, fit = Object.assign(() => J.fit || (J.fit = garageCarSide(0.7)), { still: true });
        const st = { x: side.x, z: side.z }, close = { x: st.x + 0.15, z: st.z };   // (close: a hand's width nearer with the gun: his head stays out of the track now)
        if (!(await trackTool(ctx, trackKit.gun, { x: S.x + 0.85, z: S.z + 0.56 }, close, fit, 'Grease into the track adjuster', jobMinutesMs(2), 'Stroke by stroke: the grease pushes the front wheel out and the track comes tight.'))) return false;
        await ctx.walk(st.x, st.z);
        await garageStep(ctx, () => garageCarSide(0.95), 'Checking how far the track hangs', jobMinutesMs(1), null, 'Not bar tight, not loose: it hangs just as far as the book says.');
        machineSkill('garage', 2);
        delete v.trackDone;
        return true;
      });
    }
