// Kelo-bot-1 — js/electronics.js
// Loaded after cnc.js. Floor 2 of his Workshop, the computer manufacturing and electronics room: a
// working PCB line. He designs the board and writes its firmware at the ESD bench, mills the board
// from copper-clad FR-4, prints solder paste through a stencil, the pick-and-place puts the parts
// down from their reels, the reflow oven melts the paste, AOI inspects it, the solder machine solders the
// through-hole connectors, the laser cuts an acrylic front panel and the FDM or SLA printer makes
// the enclosure. Then he puts it together, flashes it and tests it: a real gadget he can use (a
// weather station, an FM radio, a controller for his robot friend, a game console).
// Floor 2 machines are built only while he is up there (js/workshopbuilding.js).

// (the board line, its side row and their places: js/electronicsline.js)

function e2(def) {
      return registerWorkshopMachine({ floor: 2, kind: 'electronics', ...def });
    }

// --- The ESD bench: its stock and its hand tools ----------------------------------------------------------
// (bench space: the mat at EL_TOP, x along it, +z its front edge, where he stands.) Copper-clad blanks and acrylic
// offcuts lie stacked at its left; the board, its front panel and the printed enclosure are laid out on the mat in
// front of him; the soldering iron and the precision screwdriver lie at its right (Blender models, picked up and
// put back). Spots are within his reach from the stand.
// The benches are 1500 x 750 mm and go up and down, 700 to 1100 mm (tools/blender/workshop/electronics_benches.py):
// the mat is set 9 cm under his elbows, whichever his proportions.
const EL_BENCH = { w: 2.4, d: 1.2, lo: 1.12, hi: 1.76 };
const EL_TOP = Math.max(EL_BENCH.lo, Math.min(EL_BENCH.hi, (typeof KELO_SHOULDER !== 'undefined' ? KELO_SHOULDER.y - KELO_UPPER_ARM : 1.3) - 0.145));
const EL_SPOT = { blanks: [-0.66, 0.43], acrylic: [-0.42, 0.43], board: [0, 0.47], panel: [0, 0.388], box: [0.2, 0.43], out: [0, 0.47] };
// The design station and the programmer (real-size Blender models, tools/blender/workshop/design_station.py): the
// laptop closed at the back middle of the mat (pulled to the front while he designs), the ISP programmer at the
// back right with its plug lying in front of it. EL_STAND_Z: where he stands, in front of the bench's middle.
const EL_DESK = { laptop: [-0.06, 0.19], laptopUse: [-0.06, 0.4], prog: [0.3, 0.21], clip: [0.31, 0.32] };
const EL_STAND_Z = 0.8;
// Game time (js/worldclock.js: 1 game min = 30 real s); n game minutes in real ms
// What he says at a step that has only a title: the words of the step before stayed on the card (the elevator's at the line, the solder's at the laser)
const EL_WORDS = {
  'Laying the board under the microscope': 'Right under the lens, flat on the mat.',
  'Taking the board': 'On to the next machine with it.',
  'Taking it to the test bench': 'Now let us see if it works.',
  'Setting it in the test cradle': 'Clips on, then power.',
  'Getting a full reel of parts from the shelving': 'The placer needs a full reel first.',
  'Taking a full reel of parts off the shelving': 'This one: ten thousand little resistors.',
  'Taking the reel to the placer': 'It goes in the empty place in the feeder.',
  'Laying the blank in the mill': 'Copper side up, square to the edge.',
  'Taking the board off the mill': 'Clean traces, all of them.',
  'Laying the acrylic in the laser cutter': 'Flat on the grid, then the lid shut.',
  'Taking the board off the end of the line': 'Still a little warm.',
  'Laying the board on the AOI\'s table': 'Face up, so the cameras see every joint.',
  'Pushing the shutter up': 'Paste next.',
  'Taking the board out of the AOI': 'Seen from every side now.',
  'Laying the board in the solder machine': 'The big pins get soldered from below.',
  'The board into the enclosure': 'It has to sit on all four posts.',
  'Fitting the front panel': 'A snug fit.',
  'Pulling the laptop over': 'Design first, then the board.',
  'Opening the laptop': 'Where was I?',
  'Shutting the laptop': 'The plan is done.',
  'Pushing the laptop back': 'I need the room on the mat.',
  'Taking a copper-clad blank from the bench': 'One blank board, copper on both sides.',
  'Taking a copper-clad blank': 'One blank board, copper on both sides.',
  'Taking an acrylic offcut from the bench': 'This piece is big enough.',
  'Taking an acrylic offcut for the front panel': 'This piece is big enough for the front.',
  'Laying the board on the bench': 'It waits here for its case.',
  'Laying the front panel on the bench': 'Next to the board, so nothing gets lost.',
  'Setting the enclosure down': 'Now everything goes together.',
  'Back for the board': 'It should be done by now.',
  'Laying the board on the line\'s first belt': 'In at this end, finished at the other.',
  'Hanging the reel in the placer\'s feeder': 'Click. Now it can pick from it.',
};
function elSay(ctx, title) { ctx.say(title, EL_WORDS[title]); }
function elGameMin(n) { return typeof worldHoursMs === 'function' ? worldHoursMs(n / 60) : n * 30000; }
// The bench itself: its feet on the floor, all above its legs' sliding tubes at EL_TOP. what: the instruments on it,
// [name, x, height over the mat, z, turn], metres
const EL_BENCH_MATS = {};
function elBenchMat(m) { return EL_BENCH_MATS[m.name] || (EL_BENCH_MATS[m.name] = m); }
function elBenchFrame(what, file = 'esd-bench', w = EL_BENCH.w, more = null) {
      const g = new THREE.Group(), plain = mmGroup(g, 0, 0, 0);
      mmBox(plain, w, 0.04, EL_BENCH.d, 'offWhite', 0, EL_TOP - 0.04, 0);
      [-1, 1].forEach(s => mmBox(plain, 0.12, EL_TOP - 0.04, 0.12, 'lightGrey', s * (w / 2 - 0.144), 0, -0.1));
      // (everything that stands still on it in one group, joined per material once its models are in: one draw a finish,
      // not one a part. The models' finishes with one name are one finish: tools/blender/workshop/electronics_benches.py)
      const still = new THREE.Group(); still.userData.wholeParts = true; g.add(still);
      let waits = more ? 3 : 2;
      const put = (file, add) => { const rec = wshGlb(file), got = sc => { if (sc) add(sc); if (!--waits) mmJoin(still, []); }; if (rec.scene || !rec.promise) got(rec.scene); else rec.promise.then(got); };
      const dress = c => {
        c.traverse(o => { delete o.userData.name; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = elBenchMat(o.material); } });
        still.add(c);
        return c;
      };
      put(file, sc => {
        g.remove(plain);
        const c = sc.clone(true); c.scale.setScalar(WSH_U);
        c.getObjectByName('deck').position.y = EL_TOP / WSH_U;
        dress(c);
      });
      const lay = list => sc => list.forEach(([name, x, y, z, ry = 0]) => {
        const c = sc.getObjectByName(name).clone(true);
        c.scale.setScalar(WSH_U); c.position.set(x * WSH_U, EL_TOP + y * WSH_U, z * WSH_U); c.rotation.y = ry;
        dress(c);
      });
      put('bench-instruments', lay(what)); if (more) put('test-instruments', lay(more));
      g.userData.machineModel = 'esd';
      g.userData.top = EL_TOP;
      elStrapBuild(g);
      return g;
    }
function elBenchModel() {
      const g = elBenchFrame([['scope', -0.42, 0.468, -0.17], ['psu', -0.56, 0, -0.14], ['station', 0.42, 0, -0.18], ['holder', 0.54, 0, -0.16]]);
      const blanks = [], sheets = [];
      for (let i = 0; i < 4; i++) blanks.push(mmBox(g, 0.16, 0.006, 0.1, 'copper', EL_SPOT.blanks[0], EL_TOP + i * 0.006, EL_SPOT.blanks[1]));
      for (let i = 0; i < 3; i++) sheets.push(mmBox(g, 0.24, 0.004, 0.16, 'glass', EL_SPOT.acrylic[0], EL_TOP + i * 0.004, EL_SPOT.acrylic[1]));
      g.userData.blanks = blanks;
      g.userData.sheets = sheets;
      // (as many as his supply has left, js/realplaces.js)
      g.userData.stacks = { blanks: placeStack('pcbs', /FR-?4|copper-clad|circuit board/i, blanks), sheets: placeStack('acrylic', /acrylic/i, sheets) };
      wshBenchTool(g, 'soldering-iron', { tip: [0.42, EL_TOP + 0.013, 0.36], dir: [-1, 0, 0.1] });
      wshBenchTool(g, 'precision-driver', { tip: [0.42, EL_TOP + 0.012, 0.52], dir: [-1, 0, 0] });
      elBenchProp(g, 'laptop', EL_DESK.laptop);
      elBenchProp(g, 'isp-programmer', EL_DESK.prog);
      elBenchProp(g, 'isp-clip', EL_DESK.clip);
      return g;
    }
// --- The wrist strap: an elastic band on a cord to the bench's earth stud. It hangs from the stud; he takes it in
// one hand, pulls it over the other to the wrist, wears it while he handles the parts, and hangs it back
// before he walks off. The cord hangs between the stud and the band wherever that is.
const EL_STRAP = { stud: [0.15, -0.022, 0.403], hang: 0.05, links: 12, worn: null };
const _elP = new THREE.Vector3(), _elQ = new THREE.Vector3(), _elS = new THREE.Vector3(), _elR = new THREE.Quaternion(), _elMx = new THREE.Matrix4();
function elStrapBuild(bench) {
      const at = new THREE.Vector3(EL_STRAP.stud[0] * WSH_U, EL_TOP + EL_STRAP.stud[1] * WSH_U, EL_STRAP.stud[2] * WSH_U);
      const band = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 24), mmMat('blue')), snap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12), mmMat('steel'));
      ring.rotation.x = Math.PI / 2; ring.scale.z = 1.6;
      snap.rotation.x = Math.PI / 2; snap.position.z = 0.062;
      band.add(ring, snap);
      const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 6), mmMat('dark'), EL_STRAP.links);
      cord.frustumCulled = false;
      bench.add(band, cord);
      const st = bench.userData.strap = { band, cord, at, rest: new THREE.Vector3(at.x, at.y - EL_STRAP.hang * WSH_U, at.z + 0.03), bench };
      band.position.copy(st.rest); band.rotation.x = Math.PI / 2;
      elStrapCord(st);
      return st;
    }
function elStrapCord(st) {
      st.bench.updateWorldMatrix(true, false); st.band.updateWorldMatrix(true, false);
      const end = st.bench.worldToLocal(st.band.localToWorld(_elQ.set(0, 0, 0.068))), n = EL_STRAP.links, L = end.distanceTo(st.at);
      const sag = Math.min(0.3, 0.45 * L) * Math.min(1, Math.hypot(end.x - st.at.x, end.z - st.at.z) / 0.3);
      const pt = (k, v) => v.lerpVectors(st.at, end, k).setY(st.at.y + (end.y - st.at.y) * k - 4 * sag * k * (1 - k));
      for (let i = 0; i < n; i++) {
        pt(i / n, _elA); pt((i + 1) / n, _elB);
        _elD.subVectors(_elB, _elA); const len = Math.max(1e-4, _elD.length());
        _elR.setFromUnitVectors(_elY, _elD.normalize());
        st.cord.setMatrixAt(i, _elMx.compose(_elP.addVectors(_elA, _elB).multiplyScalar(0.5), _elR, _elS.set(1, len, 1)));
      }
      st.cord.instanceMatrix.needsUpdate = true;
    }
function elStrapHang(st) {
      st.bench.add(st.band); st.band.position.copy(st.rest); st.band.scale.setScalar(1); st.band.rotation.set(Math.PI / 2, 0, 0);
      if (EL_STRAP.worn === st) EL_STRAP.worn = null;
      elStrapCord(st);
    }
// Over one hand to the wrist (on), or off it and back on the stud: his other hand on the band all the way. (keloLeftHand is
// the hand at the bench's +x when he faces it, the stud's side: js/kelo-ik.js keloReachSides)
async function elStrap(ctx, on) {
      const bench = ctx.model, st = bench && bench.userData.strap;
      if (!st || typeof keloRightHand === 'undefined' || !keloRightHand || (on ? EL_STRAP.worn : EL_STRAP.worn !== st)) return;
      const front = new THREE.Vector3(-0.16, EL_TOP + 0.24, 0.42), rest = bench.localToWorld(st.rest.clone()), W = new THREE.Vector3(), Q = new THREE.Quaternion(), q0 = new THREE.Quaternion();
      const tips = () => keloRightHand.localToWorld(W.set(0, -0.2, 0)), wrist = () => keloRightHand.localToWorld(W.set(0, 0.015, 0));
      const at = st.band.getWorldPosition(new THREE.Vector3());
      // (where the band is, read between frames: on his own wrist, inside the arms' own sum, it is still where the arm hung)
      // (his fingers on the band's near edge, his other hand turned a little out: with the points further across than 0.1 the
      // arms' sum gives each to the other hand)
      const side = new THREE.Vector3(0.07, 0, 0).applyQuaternion(bench.getWorldQuaternion(new THREE.Quaternion()));
      const free = wshHands(() => ({ l: at.clone().add(side), r: bench.localToWorld(front.clone()) }));
      const put = (p, turn) => { bench.worldToLocal(_elP.copy(p)); st.band.position.copy(_elP); keloRightHand.getWorldQuaternion(Q); bench.getWorldQuaternion(q0); st.band.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)).slerp(q0.invert().multiply(Q), turn); at.copy(p); elStrapCord(st); };
      const path = k => { const e = k * k * (3 - 2 * k); if (e < 0.6) put(rest.clone().lerp(tips(), e / 0.6), e / 0.6); else put(tips().clone().lerp(wrist(), (e - 0.6) / 0.4), 1); };
      try {
        ctx.say(on ? 'Clipping on the wrist strap' : 'Hanging the wrist strap back');
        // (his right hand gets to the band first, however long a frame is)
        const t0 = performance.now(), hand = new THREE.Vector3(), b = new THREE.Vector3();
        while (performance.now() - t0 < 2500 && typeof keloLeftHand !== 'undefined' && keloLeftHand.getWorldPosition(hand).distanceTo(st.band.getWorldPosition(b)) > 0.13) { at.copy(b); await keloNextFrame(); }
        if (!on) { bench.attach(st.band); st.band.scale.setScalar(1); EL_STRAP.worn = null; }
        await ctx.animate(1700, k => path(on ? k : 1 - k));
        if (on) { keloRightHand.attach(st.band); st.band.position.set(0, 0.015, 0); st.band.quaternion.identity(); EL_STRAP.worn = st; elStrapCord(st); } else elStrapHang(st);
        await ctx.wait(200);
      } finally { free(); if (!on || EL_STRAP.worn !== st) elStrapHang(st); }
    }
// The cord follows his wrist; out of the building with it on (a job cut short), it hangs on its stud again
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => {
      const st = EL_STRAP.worn; if (!st) return;
      if (typeof indoorTrip !== 'undefined' && !indoorTrip.active || !st.bench.parent) elStrapHang(st); else elStrapCord(st);
    });
// The second bench: a stereo microscope over the work, the soldering station and a fume absorber beside it. The board
// lies under the lens (EL_SCOPE.work, bench space).
const EL_SCOPE = { z: -0.16, work: [0, 0.27] };
function elScopeBenchModel() {
      const g = elBenchFrame([['microscope', 0, 0, EL_SCOPE.z], ['station', 0.42, 0, -0.18], ['holder', 0.54, 0, -0.16], ['fume', -0.28, 0, -0.1, 0.5]]);
      wshBenchTool(g, 'soldering-iron', { tip: [0.42, EL_TOP + 0.013, 0.36], dir: [-1, 0, 0.1] });
      g.userData.machineModel = 'scopebench';
      return g;
    }
// The board he brings from the AOI, looked over under the microscope; a joint the AOI flagged is done again with the
// iron. Then it is in his hands again. (Part of the AOI's stop: a saved job's stops keep their numbers.)
async function elScopeCheck(ctx0, b, flagged) {
      const model = typeof wsModels !== 'undefined' && wsModels.scopebench, def = WORKSHOP_MACHINES.scopebench;
      if (!model || !def || !ctx0.walk) return false;
      const ctx = { ...ctx0, def, model };
      await elBackToStand(ctx);
      model.attach(b); b.rotation.set(0, 0, 0);
      b.position.set(EL_SCOPE.work[0], EL_TOP, EL_SCOPE.work[1]);
      b.updateMatrixWorld(true);
      elSay(ctx, 'Laying the board under the microscope');
      await wshPut(b);
      await elStrap(ctx, true);
      const knob = s => wshWorld(model, s * 0.088, EL_TOP + 0.496, EL_SCOPE.z * WSH_U + 0.432);
      const iron = model.userData.wshTools && model.userData.wshTools['soldering-iron'];
      if (flagged) {
        const r = b.userData.parts[1] || b.userData.parts[0];
        await wshUseTool(ctx, iron, {
          title: 'Reworking the tombstoned resistor', ms: elGameMin(1),
          work: (k, t) => ({ ...elToolOver(model, b, r.position.x, 0.012, r.position.z, t * 9), dir: new THREE.Vector3(-0.75, -0.4, -0.5) }),
          other: () => b.localToWorld(new THREE.Vector3(-0.07, 0.01, 0.04)),
          speech: 'A dab of the iron on each end and it lies down flat.'
        });
      }
      const free = wshHands(() => ({ l: knob(-1), r: knob(1) }));
      try { await machineStep(ctx, 'Checking the joints under the microscope', elGameMin(1), null, flagged ? 'Flat now, and shiny on both ends.' : 'Shiny little hills of solder, every one.'); } finally { free(); }
      await elStrap(ctx, false);
      elSay(ctx, 'Taking the board');
      await elTake(ctx, b);
      return true;
    }
// The test bench: the same bench 1.2 m wide, with a supply, an oscilloscope, a bench multimeter and a padded cradle for the
// finished gadget (EL_TEST, bench space). It is switched on there and looked at before it leaves the floor.
const EL_TEST = { w: 1.92, seat: [0, 0.016 * WSH_U, 0.24 * WSH_U], knob: [-0.345 * WSH_U, 0.115 * WSH_U, 0.075 * WSH_U] };
function elTestBenchModel() {
      const g = elBenchFrame([['scope', -0.30, 0.468, -0.17], ['psu', -0.42, 0, -0.14]], 'test-bench', EL_TEST.w, [['dmm', 0.05, 0.468, -0.19], ['fixture', 0, 0, 0.24]]);
      g.userData.machineModel = 'testbench';
      return g;
    }
// The finished gadget from the assembly bench to the cradle: strap on, the supply turned up, watched while it runs. Part of
// the assembly's stop, so a saved job's stops keep their numbers. False when there is no test bench to go to.
async function elTestIt(ctx0, box, gadget) {
      const model = typeof wsModels !== 'undefined' && wsModels.testbench, def = WORKSHOP_MACHINES.testbench;
      if (!model || !def || !ctx0.walk || !box) return false;
      const ctx = { ...ctx0, def, model };
      elSay(ctx, 'Taking it to the test bench');
      if (!(await elTake(ctx, box))) return false;
      await elBackToStand(ctx);
      // (the last job's gadget went into his things when it was finished: this one takes its place)
      model.children.filter(c => c.userData && c.userData.elBox && c !== box).forEach(c => model.remove(c));
      model.attach(box); box.rotation.set(0, 0, 0);
      box.position.set(EL_TEST.seat[0], EL_TOP + EL_TEST.seat[1], EL_TEST.seat[2]); box.updateMatrixWorld(true);
      elSay(ctx, 'Setting it in the test cradle');
      await wshPut(box);
      await elStrap(ctx, true);
      const free = wshHands(() => ({ l: box.localToWorld(new THREE.Vector3(EL_BOX.w / 2, EL_BOX.h * 0.6, 0)), r: wshWorld(model, EL_TEST.knob[0], EL_TOP + EL_TEST.knob[1], EL_TEST.knob[2]) }));
      try { await machineStep(ctx, `Testing ${plainItem(gadget.name).toLowerCase()}`, elGameMin(2), null, `Power on, current steady. It works! ${gadget.emoji}`); } finally { free(); }
      await elStrap(ctx, false);
      return true;
    }
// The bench-top selective solder machine, key 'wave' (a saved job's name for this step): a small fountain of molten solder
// goes from pin to pin under the board. 940 x 620 x 442 mm on its stand (tools/blender/workshop/electronics_test_solder.py).
// Its lid stands open until he shuts it. userData: lid, pot (nodes), board (where the board lies, model space).
const EL_SOLDER = { open: -1.0, board: [0, 1.05 * WSH_U, 0.06 * WSH_U], pins: [[-0.034, -0.016], [-0.017, -0.016], [0, -0.016], [0.017, -0.016], [0.034, -0.016], [0.034, 0.016], [0.017, 0.016], [0, 0.016], [-0.017, 0.016], [-0.034, 0.016]] };
function selectiveSolderModel() {
      const g = new THREE.Group(), plain = mmGroup(g, 0, 0, 0), rec = wshGlb('selective-solder');
      mmBox(plain, 1.6, 1.25, 1.12, 'lightGrey', 0, 0, 0); mmBox(plain, 1.5, 0.36, 0.99, 'offWhite', 0, 1.25, 0);
      const add = sc => {
        if (!sc) return;
        const c = sc.clone(true); c.scale.setScalar(WSH_U);
        c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        g.remove(plain); g.add(c);
        const lid = c.getObjectByName('lid'), pot = c.getObjectByName('pot');
        lid.traverse(o => { if (o.isMesh && /smoke/.test(o.material.name)) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.45; o.material.depthWrite = false; } });
        lid.rotation.x = EL_SOLDER.open; pot.userData.home = pot.position.clone();
        Object.assign(g.userData, { lid, pot, handle: c.getObjectByName('mark_handle'), start: c.getObjectByName('mark_start') });
      };
      if (rec.scene) add(rec.scene); else if (rec.promise) rec.promise.then(add);
      g.userData.machineModel = 'wave';
      return g;
    }
// Its lid shut or opened by its grip
async function elSolderLid(ctx, open) {
      const u = ctx.model.userData; if (!u.lid) return;
      const from = u.lid.rotation.x, to = open ? EL_SOLDER.open : 0, P = new THREE.Vector3();
      const free = wshHands(() => { u.handle.updateWorldMatrix(true, false); return u.handle.getWorldPosition(P); });
      // (he leans back from its edge, his chin up, as at the line's lids: js/electronicsline.js smtOpen)
      const T = typeof indoorTrip !== 'undefined' && indoorTrip.active && !wshHolding() ? indoorTrip : null, was = T && T.pose, back = () => { keloBody.rotation.x = -0.16; keloHead.rotation.x = -0.05; };
      if (T) { T.pose = back; smtChinUp.on = true; }
      try { await ctx.wait(450); await ctx.animate(1100, k => { u.lid.rotation.x = from + (to - from) * k * k * (3 - 2 * k); }); } finally { free(); smtChinUp.on = false; if (T && T.pose === back) T.pose = was || null; }
    }
// The pot at part k of its round: along under the board to each pin, up to it, a moment there, down again
function elSolderAt(u, k) {
      if (!u.pot) return;
      const P = EL_SOLDER.pins, f = Math.max(0, Math.min(P.length - 1e-6, k * P.length)), i = Math.floor(f), t = f - i, a = i ? P[i - 1] : [0, 0], b = P[i], m = Math.min(1, t / 0.3), e = m * m * (3 - 2 * m);
      const up = t < 0.3 ? 0 : t < 0.42 ? (t - 0.3) / 0.12 : t < 0.88 ? 1 : (1 - t) / 0.12;
      u.pot.position.set(u.pot.userData.home.x + a[0] + (b[0] - a[0]) * e, u.pot.userData.home.y + up * 0.0165, u.pot.userData.home.z + a[1] + (b[1] - a[1]) * e);
    }
function elStorageModel() {
      const g = new THREE.Group(), plain = mmBox(g, 1.44, 2.88, 0.72, 'lightGrey', 0, 0, 0), rec = wshGlb('parts-storage');
      const add = sc => {
        if (!sc) return;
        const c = sc.clone(true); c.scale.setScalar(WSH_U);
        c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        g.remove(plain); g.add(c);
      };
      if (rec.scene) add(rec.scene); else if (rec.promise) rec.promise.then(add);
      // (the next tape reel for the placer stands beside the drawer cabinet; a fresh one each time the floor is built)
      const reel = g.userData.reel = smtReel(); reel.position.set(0.34 * WSH_U, (0.955 + 0.0875) * WSH_U, 0.10 * WSH_U); g.add(reel);
      g.userData.machineModel = 'elparts';
      return g;
    }
// A real-size prop off its model (assets/models/workshop/<file>.glb, metres, drawn at WSH_U units a metre), laid on
// the bench at at = [x, z] (bench space) once it has loaded; null until then (or if it fails: his hands then go to
// the spot itself). userData.node(name): one of its named nodes (the laptop's lid, its marks)
function elBenchProp(bench, file, at, ry = 0) {
      if (!bench) return null;
      const props = bench.userData.elProps = bench.userData.elProps || {};
      if (props[file]) return props[file];
      const rec = wshGlb(file);
      if (!rec.scene) {
        if (rec.promise && !rec.failed && !bench.userData['elWait_' + file]) { bench.userData['elWait_' + file] = true; rec.promise.then(() => { if (bench.parent) elBenchProp(bench, file, at, ry); }); }
        return null;
      }
      const g = new THREE.Group(), c = rec.scene.clone(true);
      c.scale.setScalar(WSH_U);
      c.traverse(o => { if (o.isMesh) { o.castShadow = true; if (o.material && /led|screen/.test(o.material.name || '')) o.material = o.material.clone(); } });
      g.add(c);
      g.position.set(at[0], EL_TOP, at[1]);
      g.rotation.y = ry;
      g.name = 'el-' + file;
      g.userData.elProp = file;
      g.userData.rest = { x: at[0], z: at[1], ry };
      g.userData.node = n => c.getObjectByName(n);
      bench.add(g);
      props[file] = g;
      if (file === 'laptop') elScreenBuild(g);
      if (/^isp-/.test(file)) elIspCord(bench);
      return g;
    }
function elProp(bench, file) { return bench && bench.userData.elProps ? bench.userData.elProps[file] || null : null; }
// A point of a prop's named node (offset in metres, the model's own size), in the world
function elNodeWorld(prop, name, dx = 0, dy = 0, dz = 0) {
      const o = prop && prop.userData.node(name);
      if (!o) return prop ? wshWorld(prop, 0, 0, 0) : null;
      o.updateMatrixWorld(true);
      return o.localToWorld(new THREE.Vector3(dx, dy, dz));
    }
// What the laptop's screen shows: the board layout (copper traces and parts) while he designs it, then the firmware's
// lines while he writes it; each grows with his work (elScreenShow). In the screen mark's space, metres.
function elScreenBuild(lap) {
      const mark = lap.userData.node('screen_mark');
      if (!mark) return;
      const layout = new THREE.Group(), code = new THREE.Group();
      layout.visible = code.visible = false;
      mark.add(layout); mark.add(code);
      let s = 7;
      const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      // the board outline, then traces between pads and the parts' footprints
      mmBox(layout, 0.2, 0.0002, 0.0015, 'lampGreen', 0, 0, 0.055, { centre: true });
      mmBox(layout, 0.2, 0.0002, 0.0015, 'lampGreen', 0, 0, -0.055, { centre: true });
      mmBox(layout, 0.0015, 0.0002, 0.11, 'lampGreen', -0.1, 0, 0, { centre: true });
      mmBox(layout, 0.0015, 0.0002, 0.11, 'lampGreen', 0.1, 0, 0, { centre: true });
      const items = [];
      for (let i = 0; i < 26; i++) {
        const x = -0.085 + rnd() * 0.17, z = -0.045 + rnd() * 0.09;
        items.push(i % 4 === 3
          ? mmBox(layout, 0.012 + rnd() * 0.014, 0.0002, 0.008 + rnd() * 0.01, 'offWhite', x, 0, z, { centre: true })
          : i % 2 ? mmBox(layout, 0.015 + rnd() * 0.05, 0.0002, 0.0012, 'copper', x, 0, z, { centre: true })
            : mmBox(layout, 0.0012, 0.0002, 0.012 + rnd() * 0.035, 'copper', x, 0, z, { centre: true }));
      }
      const lines = [];
      for (let i = 0; i < 15; i++) {
        const w = 0.03 + rnd() * 0.15, indent = (i % 5 === 0 ? 0 : i % 3 ? 0.01 : 0.02);
        lines.push(mmBox(code, w, 0.0002, 0.0035, i % 6 === 2 ? 'lampGreen' : 'offWhite', -0.115 + indent + w / 2, 0, 0.063 - i * 0.0085, { centre: true }));
      }
      items.forEach(o => { o.visible = false; });
      lines.forEach(o => { o.visible = false; });
      lap.userData.screen = { layout, code, items, lines };
    }
// The screen as far as he has got: which ('layout' or 'code', or null: dark), k 0..1
function elScreenShow(lap, which, k = 1) {
      const sc = lap && lap.userData.screen;
      if (!sc) return;
      sc.layout.visible = which === 'layout';
      sc.code.visible = which === 'code';
      const list = which === 'layout' ? sc.items : which === 'code' ? sc.lines : [];
      list.forEach((o, i) => { o.visible = i < Math.ceil(k * list.length); });
    }
// The programmer's ribbon cable, from its port to the plug wherever the plug is, sagging onto the bench between
const _elY = new THREE.Vector3(0, 1, 0), _elA = new THREE.Vector3(), _elB = new THREE.Vector3(), _elM = new THREE.Vector3(), _elD = new THREE.Vector3();
function elIspCord(bench) {
      const prog = elProp(bench, 'isp-programmer'), clip = elProp(bench, 'isp-clip');
      if (!prog || !clip) return;
      let cord = bench.userData.elCord;
      if (!cord) {
        const geo = new THREE.CylinderGeometry(0.006, 0.006, 1, 6), mat = mmMat('dark');
        cord = bench.userData.elCord = [new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat)];
        cord.forEach(c => { c.name = 'el-isp-cable'; bench.add(c); });
      }
      bench.updateMatrixWorld(true);
      const a = bench.worldToLocal(elNodeWorld(prog, 'port_mark')), b = bench.worldToLocal(elNodeWorld(clip, 'cord'));
      _elM.addVectors(a, b).multiplyScalar(0.5);
      _elM.y = Math.max(EL_TOP + 0.006, Math.min(a.y, b.y) - 0.04);
      [[a, _elM], [_elM, b]].forEach(([p, q], i) => {
        _elD.subVectors(q, p);
        const L = _elD.length();
        cord[i].position.copy(p).addScaledVector(_elD, 0.5);
        cord[i].scale.set(1, Math.max(0.001, L), 1);
        if (L > 1e-6) cord[i].quaternion.setFromUnitVectors(_elY, _elD.normalize());
      });
    }
// The top one of a stack still there (the stack is whole again when the floor is built again: restocked)
function elStackTop(list) {
      const left = (list || []).filter(o => o.visible);
      return left.length ? left[left.length - 1] : null;
    }
// A point on the bench top (bench space), in the world
function elOnBench(bench, [x, z], up = 0) { return wshWorld(bench, x, EL_TOP + up, z); }

// The board: one object that goes from machine to machine (shown where it is, a copy in his hands between)
function elNewBoard() {
      const b = pcbBoardModel();
      b.userData.elBoard = true;
      b.children[0].material = mmMat('copper');   // a copper-clad blank until the mill has cut the traces
      return b;
    }
function elBoardStage(b, { milled = true, paste = false, parts = 0 } = {}) {
      b.children[0].material = mmMat(milled ? 'pcb' : 'copper');
      b.userData.paste.visible = paste;
      b.userData.parts.forEach((p, i) => { p.visible = i < parts; });
    }
// The board, wherever it is shown (a line machine, the mill, the bench)
const EL_BOARD_PLACES = ['pcbmill', 'paste', 'pnp', 'reflow', 'aoi', 'scopebench', 'wave', 'esd', 'testbench'];
function elFindBoard() {
      for (const key of EL_BOARD_PLACES) {
        const m = typeof wsModels !== 'undefined' && wsModels[key];
        if (!m) continue;
        let found = null;
        m.traverse(o => { if (!found && o.userData && o.userData.elBoard) found = o; });
        if (found) return found;
      }
      return null;
    }
// The line machine or bench he stands at and works on, not on his way to one: its key, or null (js/followcam.js fcamLineSide)
const EL_WORK_AT = [...EL_BOARD_PLACES, 'laser', 'encbench'], EL_WORK_NEAR = 1.1, elWorkStands = new Map();
function elAtWork() {
      if (typeof indoorTrip === 'undefined' || !indoorTrip.active || indoorTrip.path || typeof workshopTrip === 'undefined' || workshopTrip.floor !== 2 || !state.isPracticing || typeof wsGroup === 'undefined' || !wsGroup) return null;
      const x = keloGroup.position.x - wsGroup.position.x, z = keloGroup.position.z - wsGroup.position.z;
      let at = null, near = EL_WORK_NEAR;
      for (const key of EL_WORK_AT) {
        const def = WORKSHOP_MACHINES[key];
        if (!def || !wsModels[key]) continue;
        let s = elWorkStands.get(key); if (!s) elWorkStands.set(key, s = machineStand(def));   // (asked every frame)
        const d = Math.hypot(s.x - x, s.z - z);
        if (d < near && Math.sin(keloGroup.rotation.y) * (def.at.x - x) + Math.cos(keloGroup.rotation.y) * (def.at.z - z) > 0) { near = d; at = key; }
      }
      return at;
    }
// A spot round a machine (its own space), as a Workshop-local point to walk to
function elSpot(model, lx, lz) {
      const p = wshWorld(model, lx, 0, lz);
      return { x: p.x - wsGroup.position.x, z: p.z - wsGroup.position.z };
    }
async function elWalkTo(ctx, model, lx, lz, faceX = 0, faceZ = 0) {
      if (!ctx.walk && !ctx.face) return;
      const s = elSpot(model, lx, lz), f = elSpot(model, faceX, faceZ);
      if (ctx.walk) await ctx.walk(s.x, s.z);
      if (ctx.face) ctx.face(f.x, f.z);
    }
// Back to where he stands at a machine
async function elBackToStand(ctx) {
      const def = ctx.def || (ctx.stop && WORKSHOP_MACHINES[ctx.stop.key]);
      if (!def || !ctx.walk || typeof machineStand !== 'function') return;
      const s = machineStand(def);
      await ctx.walk(s.x, s.z);
      if (ctx.face) ctx.face(def.at.x, def.at.z);
    }
// A step back from a machine, his face to it: he turned right round and back again for 12 cm
async function elStepBack(ctx, model, z) {
      if (!ctx.walk || typeof indoorTrip === 'undefined' || !indoorTrip.active) return;
      const s = elSpot(model, 0, z), ry = indoorTrip.rotY;
      indoorTrip.faceFn = () => ry; indoorTrip.back = true;
      try { await ctx.walk(s.x, s.z); } finally { indoorTrip.faceFn = null; indoorTrip.back = false; }
    }
// A full reel off the parts shelving into the placer's empty feeder place, the empty one's place shown empty until then
async function elLoadReel(ctx0) {
      const shelf = wsModels.elparts, def = WORKSHOP_MACHINES.elparts, m = ctx0.model, u = m.userData;
      if (!shelf || !def || !ctx0.walk || u.reelIn || !shelf.userData.reel || !shelf.userData.reel.visible) return false;
      const ctx = { ...ctx0, def, model: shelf };
      elSay(ctx, 'Getting a full reel of parts from the shelving');
      await elBackToStand(ctx);
      elSay(ctx, 'Taking a full reel of parts off the shelving');
      if (!(await elTake(ctx, shelf.userData.reel))) return false;
      elSay(ctx, 'Taking the reel to the placer');
      await elBackToStand(ctx0);
      const reel = smtReel();
      reel.position.set(0.028 * SMT_U, 0.64 * SMT_U, u.d / 2 - 0.085 * SMT_U);
      m.add(reel); reel.updateMatrixWorld(true);
      elSay(ctx0, 'Hanging the reel in the placer\'s feeder');
      await wshPut(reel);
      u.reelIn = true;
      if (typeof liftPartsUse === 'function') liftPartsUse();
      return true;
    }
// Into his hands, done with the machine's controls first: that pose (js/workshopbuilding.js wsWorkPose) played on over the take, and with
// some of its clips his arms were 24 to 28 cm wide of the board a moment later (BUG-449)
async function elTake(ctx, obj) {
      if (ctx && typeof ctx.idle === 'function') ctx.idle();
      return wshTake(obj);
    }
// The board into his hands if it is not there already: from wherever it was left (he walks to it)
async function elFetchBoard(ctx) {
      if (wshHolding()) return true;
      const b = elFindBoard();
      if (!b) return false;
      let m = b.parent;
      while (m && !(m.userData && m.userData.machineKey) && m.parent && m.parent !== wsGroup) m = m.parent;
      const key = m && m.userData && m.userData.machineKey;
      const def = key && WORKSHOP_MACHINES[key];
      if (key === 'reflow') return elTakeFromExit(ctx, b);
      if (def && ctx.walk && typeof machineStand === 'function') { const s = machineStand(def); await ctx.walk(s.x, s.z); if (ctx.face) ctx.face(def.at.x, def.at.z); }
      return elTake(ctx, b);
    }

// The SMT conveyors: the board rides on the rails at railY, in the machine's own space; between two machines it
// rides the link conveyor from one's out-feed onto the next one's in-feed (never jumps)
function boardThrough(model, board, k) {
      const u = model.userData;
      board.position.set(-u.w / 2 - 0.05 + k * (u.w + 0.1), u.railY, u.railZ || 0);
    }
async function elRideOnto(ctx, b, model) {
      const u = model.userData;
      if (b.parent === model) return;
      model.attach(b);
      b.rotation.set(0, 0, 0);
      const from = b.position.clone(), to = new THREE.Vector3(-u.w / 2 - 0.05, u.railY, u.railZ || 0);
      const ms = Math.max(300, from.distanceTo(to) / 0.3 * 1000);   // a link conveyor, about 0.19 m/s
      await ctx.animate(ms, k => b.position.lerpVectors(from, to, k));
    }

// (the bench faces where he stands: its front, ESD mat and tools toward him, its pegboard behind)
e2({ key: 'esd', name: 'ESD electronics bench', short: 'electronics bench', at: { x: 2.86, z: -1.0, ry: -Math.PI / 2 }, size: { w: EL_BENCH.w, h: 3.2, d: EL_BENCH.d }, learnAs: 'pcbline', model: elBenchModel, stand: { x: 2.86 - EL_STAND_Z, z: -1.0 } });
e2({ key: 'scopebench', name: 'Microscope and soldering bench', short: 'microscope bench', at: { x: 2.86, z: 1.7, ry: -Math.PI / 2 }, size: { w: EL_BENCH.w, h: 3.2, d: EL_BENCH.d }, learnAs: 'pcbline', model: elScopeBenchModel, stand: { x: 2.86 - EL_STAND_Z, z: 1.7 } });
// Reels, small parts and bins, by the lift
e2({ key: 'elparts', name: 'Parts shelving', short: 'parts shelving', at: { x: 1.74, z: 6.96, ry: Math.PI }, size: { w: 1.44, h: 2.88, d: 0.72 }, learnAs: 'pcbline', model: elStorageModel, stand: { x: 1.74, z: 6.05 } });
e2({ key: 'paste', name: 'DEK solder paste printer', short: 'solder paste printer', at: smtAt('paste'), size: smtSize('paste'), leads: smtLeads('paste'), learnAs: 'pcbline', skill: 'Solder paste printing', model: smtPrinterModel, stand: smtStand('paste') });
e2({ key: 'pnp', name: 'Juki pick-and-place machine', short: 'pick-and-place', at: smtAt('pnp'), size: smtSize('pnp'), leads: smtLeads('pnp'), learnAs: 'pcbline', skill: 'Pick and place', model: smtPlacerModel, stand: smtStand('pnp', 0.1 * 1.6) });
e2({ key: 'reflow', name: 'Reflow oven', short: 'reflow oven', at: smtAt('reflow'), size: smtSize('reflow'), leads: smtLeads('reflow'), learnAs: 'pcbline', skill: 'Reflow soldering', model: smtOvenModel, stand: smtStand('reflow') });
e2({ key: 'aoi', name: 'AOI inspection machine', short: 'AOI', at: smtAt('aoi'), size: smtSize('aoi'), learnAs: 'pcbline', skill: 'Optical inspection', model: smtAoiModel, stand: smtStand('aoi') });
// Along the south wall, from the stair to the lift: through-hole soldering, the test bench, the shelving
e2({ key: 'wave', name: 'Selective solder machine', short: 'solder machine', at: { x: -1.9, z: 6.75, ry: Math.PI }, size: { w: 1.6, h: 1.96, d: 1.12 }, learnAs: 'pcbline', skill: 'Selective soldering', model: selectiveSolderModel, stand: { x: -1.9, z: 5.85 } });
e2({ key: 'testbench', name: 'Test bench', short: 'test bench', at: { x: 0, z: 6.74, ry: Math.PI }, size: { w: EL_TEST.w, h: 3.2, d: EL_BENCH.d }, learnAs: 'pcbline', model: elTestBenchModel, stand: { x: 0, z: 6.74 - EL_STAND_Z } });
e2({ key: 'encbench', name: 'Enclosure printer bench (FDM + SLA)', short: 'enclosure printers', at: { x: -3.45, z: 3.56, ry: Math.PI / 2 }, size: { w: 1.6, h: 1.3, d: 0.7 }, learnAs: 'pcbline', skill: 'Printing enclosures',
  stand: { x: -2.87, z: 3.56 },
  model: () => {
    const g = workBenchModel(1.6, 0.7);
    const f = fdmPrinterModel(); f.position.set(-0.4, 0.98, 0.05); g.add(f);
    const s = slaPrinterModel(); s.position.set(0.4, 0.98, 0.05); g.add(s);
    g.userData.fdm = f; g.userData.sla = s;
    if (s.userData.uv) smtGlowTag(s.userData.uv.material);
    // the print scraper lies on the bench in front of the printers
    wshBenchTool(g, 'print-scraper', { tip: [0.08, 0.98 + 0.009, 0.27], dir: [-1, 0, 0] });
    // (it takes shadows as the line's machines do: only parts alike in that are drawn together, js/picturebatch.js)
    g.traverse(o => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; });
    return g;
  } });

// The PCB mill and the laser have jobs of their own too
e2({
  key: 'pcbmill', name: 'LPKF ProtoMat PCB mill', short: 'PCB mill', at: smtAt('pcbmill'), size: smtSize('pcbmill'), emoji: '🟩', skill: 'PCB milling', model: smtMillModel,
  stand: smtStand('pcbmill'),
  wiki: ['Printed circuit board milling'], learned: 'A PCB mill cuts the copper away from a copper-clad FR-4 board around each trace with tiny engraving bits, then drills the holes and cuts the outline, so a prototype board is ready in an hour.',
  needs: ['pcbs', 'millBits', 'esdStrap'], words: [/pcb mill|protomat|lpkf|mill (a |me a )?(pcb|board)/i],
  products: ['A PCB-milled prototype board'], makes: [/prototype board|pcb/],
  plan(job) {
    const key = this.key, name = 'A PCB-milled prototype board';
    return {
      title: 'Milling a prototype circuit board', product: name,
      stops: [
        { floor: 2, key: 'esd', act: async ctx => { await elTakeFromStack(ctx, 'blanks', 'Taking a copper-clad blank from the bench'); return true; } },
        { floor: 2, key, act: async ctx => { await pcbMillStep(ctx); return true; } }
      ],   // (the new board goes home in his hands: js/realplaces.js)
      collect: (ctx, title, rec) => elCollect(ctx, title, 'pcbmill', rec),
      cleanup: wshLetGo,
      finish: () => { const b = elFindBoard(); if (b && !b.visible && b.parent === wsModels.pcbmill) b.parent.remove(b); addMadeThing(name, 'PCB mill', { emoji: '🟩' }); machineSkill(key, 6); }
    };
  }
});
e2({
  key: 'laser', name: 'Trotec laser cutter / marker', short: 'laser cutter', at: smtAt('laser'), size: smtSize('laser'), emoji: '🔴', skill: 'Laser cutting', model: smtLaserModel,
  stand: smtStand('laser'),
  wiki: ['Laser cutting'], learned: 'A CO2 laser cutter burns through acrylic, wood and card along vector lines and engraves raster images. The lid must stay shut (the beam is invisible and dangerous) and the fume extraction must run.',
  needs: ['acrylic', 'safetyGlasses'], words: [/laser (cut|cutter|mark|engrav)|trotec/i],
  products: ['A laser-cut acrylic sign', 'A laser-cut acrylic front panel'], makes: [/acrylic|panel|laser/],
  plan(job) {
    const key = this.key, name = job.make ? madeName('laser-cut', 'acrylic', job.make, this.products[0]) : this.products[0];
    return {
      title: `Laser cutting ${wsWhat(name)}`, product: name,
      stops: [
        { floor: 2, key: 'esd', act: async ctx => { await elTakeFromStack(ctx, 'sheets', 'Taking an acrylic offcut from the bench'); return true; } },
        { floor: 2, key, act: async ctx => { await laserStep(ctx, name, { w: 0.2, d: 0.12 }); return true; } }
      ],
      cleanup: wshLetGo,
      finish: () => { addMadeThing(name, 'laser cutter', { emoji: '🔴' }); machineSkill(key, 6); }
    };
  }
});

// (the nitrile glove station, js/nitrilegloves.js, by the rail at the end of the side row: the placer stands where it was)
if (WORKSHOP_MACHINES.gloves2) WORKSHOP_MACHINES.gloves2.at = { x: -3.6, z: 5.0, ry: Math.PI / 2 };

// Job times (Jeremiah: short game times; the JOB_TIMES keys of js/jobtimes.js on fix/job-times, to switch to
// once it lands): the PCB mill runs on its own for 45 game min ('electronics.pcb.mill'), the pick-and-place for 10
// ('electronics.pickplace'); a laser-cut part set takes about 4 ('laser.cut'), watched (the lid stays shut).
if (typeof WS_CYCLES !== 'undefined') {
  if (WS_CYCLES.pcbmill) WS_CYCLES.pcbmill.hours = 45 / 60;
  // (the line's two machines that run by themselves once he has loaded them: the pick-and-place 10 game min
  // ('electronics.pickplace') and the reflow oven 8 ('electronics.reflow'); he leaves each and comes back. The whole line
  // in one go is print 1, place 10 and bake 8; the two on their own are for a job saved between them)
  // (and in the gadget job the PCB mill's own 45 game min: before, it was 6 real s there, watched)
  // (the enclosure's print too: a small part, about 2 game h, 'additive.print.small')
  WS_CYCLES.pcbline = { steps: [[/^Milling the traces/, 45 / 60], [/^The line runs/, 19 / 60], [/^Placing the components/, 10 / 60], [/^Reflow: /, 8 / 60], [/^Printing the enclosure/, 2]], alone: true, collect: 'Back for the board' };
  if (WS_CYCLES.laser) WS_CYCLES.laser.hours = 4 / 60;
  // (one of the bench's two printers runs, and it is the enclosure he comes back for, not the board, BUG-357)
  Object.assign(WORKSHOP_MACHINES.encbench, { called: 'enclosure printer', collectWords: 'Back for the enclosure' });
}

// --- The steps (shared by the line and the single-machine jobs) -------------------------------------
// Designing the board and writing its firmware on the laptop: he pulls it over to the front of the mat, opens it,
// designs the layout (left hand on the keys, right on the touchpad) and writes the firmware (both hands typing)
// while the screen fills, then shuts it and pushes it back. Kelo's own time, 9 game min in all (JOB_TIMES
// 'electronics.gadget', 20 game min of his work for the gadget: design 5 + firmware 4 here, the laser panel 4,
// filament 1, scraping 1, screwing 2, flashing 1, testing 2).
async function elDesign(ctx, bench, gadget) {
      const lap = elProp(bench, 'laptop');
      const design = ['Designing the schematic and board layout', elGameMin(5), 'Schematic, footprints, then routing the traces. Two layers is plenty.'];
      const code = ['Writing the firmware', elGameMin(4), `The firmware ${gadget.firmware}.`];
      if (!lap) {
        // (the laptop's model has not loaded: his hands on the bench's front edge)
        const free = wshHands(() => ({ l: elOnBench(bench, [-0.1, 0.32]), r: elOnBench(bench, [0.2, 0.3]) }));
        try { await machineStep(ctx, design[0], design[1], null, design[2]); await machineStep(ctx, code[0], code[1], null, code[2]); } finally { free(); }
        return;
      }
      const u = lap.userData, lid = u.node('lid'), D = EL_DESK, ease = k => k * k * (3 - 2 * k);
      await elWalkTo(ctx, bench, D.laptopUse[0], EL_STAND_Z, D.laptopUse[0], 0);
      // his hands on its two sides, sliding it over the mat to him (and back at the end)
      const slide = async (z0, z1, title) => {
        elSay(ctx, title);
        const free = wshHands(() => ({ l: wshWorld(lap, -0.238, 0.012, 0.03), r: wshWorld(lap, 0.238, 0.012, 0.03) }));
        try { await ctx.wait(500); await ctx.animate(1400, k => { lap.position.z = z0 + (z1 - z0) * ease(k); }); await ctx.wait(250); } finally { free(); }
      };
      const lidTo = async (a, title) => {
        elSay(ctx, title);
        const free = wshHands(() => ({ l: wshWorld(lap, -0.2, 0.012, 0.12), r: elNodeWorld(lap, 'lid_edge') }));
        const a0 = lid.rotation.x;
        try { await ctx.wait(400); await ctx.animate(1100, k => { lid.rotation.x = a0 + (a - a0) * ease(k); }); await ctx.wait(200); } finally { free(); }
      };
      await slide(u.rest.z, D.laptopUse[1], 'Pulling the laptop over');
      await lidTo(-1.92, 'Opening the laptop');
      // typing: each finger tap a few mm down onto the keys; the touchpad finger draws little loops
      const tap = (ph, t) => Math.max(0, Math.sin(t * 17 + ph)) * 0.004;
      let tt = 0;
      elScreenShow(lap, 'layout', 0);
      let free = wshHands(() => ({ l: elNodeWorld(lap, 'keys_l', 0, -tap(0, tt), 0), r: elNodeWorld(lap, 'pad', Math.sin(tt * 1.3) * 0.025, 0, Math.cos(tt * 0.9) * 0.015) }));
      try { await machineStep(ctx, design[0], design[1], (k, t) => { tt = t; elScreenShow(lap, 'layout', k); }, design[2]); } finally { free(); }
      elScreenShow(lap, 'code', 0);
      free = wshHands(() => ({ l: elNodeWorld(lap, 'keys_l', 0, -tap(0, tt), 0), r: elNodeWorld(lap, 'keys_r', 0, -tap(2.1, tt), 0) }));
      try { await machineStep(ctx, code[0], code[1], (k, t) => { tt = t; elScreenShow(lap, 'code', k); }, code[2]); } finally { free(); }
      elScreenShow(lap, null);
      await lidTo(0, 'Shutting the laptop');
      await slide(lap.position.z, u.rest.z, 'Pushing the laptop back');
    }

// The enclosure on the printer's plate (FDM bed or SLA platform, upside down there), k of it printed: the one
// there already (a reload shows it again), or a new one
function elEncPrint(m, sla, k = 1) {
      const printer = sla ? m.userData.sla : m.userData.fdm, pu = printer.userData;
      const host = sla ? pu.platform : pu.bed;
      let box = host.children.find(c => c.userData && c.userData.elPrint);
      if (!box) {
        box = elEnclosure(sla ? 'greyResin' : 'orange');
        box.userData.elPrint = true;
        if (sla) { box.rotation.x = Math.PI; box.position.set(0, -0.015, 0); } else box.position.set(0, 0.016, 0);
        host.add(box);
      }
      box.scale.y = Math.max(0.001, k);
      return box;
    }
function elEncPrintAt(m, sla, box, k, t) {
      const pu = (sla ? m.userData.sla : m.userData.fdm).userData;
      if (sla) { pu.platform.position.y = 0.215 + k * 0.12; }
      else { pu.head.position.x = Math.sin(t * 7) * pu.travel.x; pu.gantry.position.y = 0.12 + k * 0.08; }
      box.scale.y = Math.max(0.001, k);
    }
// The printed enclosure off the plate with the scraper (1 game min of his work), then into his hands: at the end of
// the print, or when he comes back for it (plan.collect)
async function elEncTakeOff(ctx, sla) {
      const m = ctx.model, printer = sla ? m.userData.sla : m.userData.fdm, pu = printer.userData;
      const W = (o, x, y, z) => wshWorld(o, x, y, z);
      const box = elEncPrint(m, sla, 1);
      if (ctx.walk) await elWalkTo(ctx, m, printer.position.x, 0.58, printer.position.x, 0);
      if (sla) pu.platform.position.y = 0.36;
      else pu.gantry.position.y = 0.3;
      const scraper = m.userData.wshTools && m.userData.wshTools['print-scraper'];
      const front = () => { const p = m.worldToLocal(W(box, 0, 0.004, EL_BOX.d / 2 + 0.01)); return p; };
      await wshUseTool(ctx, scraper, {
        title: sla ? 'Prying the enclosure off the platform' : 'Scraping the enclosure off the bed', ms: elGameMin(1),
        work: (k, t) => ({ tip: front().add(new THREE.Vector3(Math.sin(t * 5) * 0.03, 0, -Math.min(1, k * 2) * 0.03)), dir: new THREE.Vector3(0, -0.25, -1) }),
        other: () => W(box, -EL_BOX.w / 2, EL_BOX.h, 0)
      });
      if (sla) box.rotation.x = 0;
      await elTake(ctx, box);
      if (box.parent) box.parent.remove(box);
      if (sla) pu.platform.position.y = 0.26; else pu.gantry.position.y = 0.12;
    }

// Flashing the firmware: his right hand takes the programmer's plug off the bench (the cable follows it), presses
// it onto the header at the gadget's corner and holds it there while the programmer's LED blinks, then lays it back;
// his left hand holds the gadget. Without the models his hands go to the gadget and its header.
async function elFlash(ctx, bench, box) {
      const clip = elProp(bench, 'isp-clip'), prog = elProp(bench, 'isp-programmer');
      const hold = () => box.localToWorld(new THREE.Vector3(-EL_BOX.w / 2, EL_BOX.h * 0.6, 0));
      const header = () => bench.worldToLocal(box.localToWorld(new THREE.Vector3(EL_BOX.w / 2 - 0.03, EL_BOX.h + 0.002, EL_BOX.d / 2 - 0.03)));
      const ms = elGameMin(1);
      if (!clip || !prog) {
        const free = wshHands(() => ({ l: hold(), r: box.localToWorld(new THREE.Vector3(EL_BOX.w / 2 - 0.03, EL_BOX.h, EL_BOX.d / 2 - 0.03)) }));
        try { await machineStep(ctx, 'Flashing the firmware', ms, null, 'Flashing... done!'); } finally { free(); }
        return;
      }
      const r = clip.userData.rest, rest = new THREE.Vector3(r.x, EL_TOP, r.z);
      const grip = () => wshWorld(clip, 0, 0.016, 0);
      const led = prog.userData.node('led_lens');
      const ledMat = led && led.material;
      const free = wshHands(() => ({ l: hold(), r: grip() }));
      const move = async (from, to, ms2) => ctx.animate(ms2, k => {
        const e = k * k * (3 - 2 * k), to2 = to();
        clip.position.lerpVectors(from, to2, e);
        clip.position.y += Math.sin(e * Math.PI) * 0.05;
        elIspCord(bench);
      });
      try {
        await ctx.wait(450);   // his hand goes to the plug where it lies
        await move(rest.clone(), header, 900);
        await machineStep(ctx, 'Flashing the firmware', ms, (k, t) => {
          clip.position.copy(header());
          elIspCord(bench);
          if (ledMat && ledMat.emissive) { ledMat.emissive.setRGB(0.1, 0.8, 0.25); ledMat.emissiveIntensity = Math.sin(t * 9) > 0 ? 1.4 : 0.05; }
        }, 'Flashing... done!');
        await move(clip.position.clone(), () => rest, 900);
        await ctx.wait(250);
      } finally {
        clip.position.copy(rest);
        elIspCord(bench);
        if (ledMat && ledMat.emissive) ledMat.emissiveIntensity = 0;
        free();
      }
    }

// From a stack on the bench into his hands (the blanks or the acrylic offcuts)
async function elTakeFromStack(ctx, stack, title) {
      const bench = ctx.model;
      elSay(ctx, title);
      const S = bench.userData.stacks && bench.userData.stacks[stack];
      const top = S ? await placeStackReady(ctx, S, stack === 'sheets' ? 'New acrylic onto the bench' : 'New blanks onto the bench', () => elBackToStand(ctx)) : elStackTop(bench.userData[stack]);
      if (!top) return false;
      elSay(ctx, title);
      const ok = await elTake(ctx, top);
      if (ok && carriedObject) carriedObject.userData.elStock = stack;
      return ok;
    }
// What he carries, set down on the bench at a spot (the board, the panel, the enclosure or a finished piece);
// the bench shows it from there on
const EL_ON_BENCH = { board: null, panel: null, box: null, out: null };
async function elSetOnBench(ctx, spot, title, obj = null) {
      const bench = ctx.model;
      const piece = obj || (spot === 'board' ? elFindBoard() : null);
      if (title) elSay(ctx, title);
      if (!piece) { if (wshHolding()) await wshLetGo(); return null; }
      bench.attach(piece);
      piece.rotation.set(0, 0, 0);
      piece.position.set(EL_SPOT[spot][0], EL_TOP, EL_SPOT[spot][1]);
      piece.updateMatrixWorld(true);
      await wshPut(piece);
      EL_ON_BENCH[spot] = piece;
      return piece;
    }
function elPanelPiece() {
      const p = new THREE.Group();
      mmBox(p, EL_BOX.w - 0.004, 0.0042, EL_BOX.h - 0.004, 'glass', 0, 0, 0);
      p.userData.elPanel = true;
      return p;
    }
// While the enclosure prints, the finished board and the front panel lie on the ESD bench. Floor 2 is taken down when he leaves
// and built again when he comes back (or after a reload): they are laid on the new bench again, once, before he is there
function elBenchLaid(rec) {
      const bench = wsModels.esd;
      if (!bench || bench.userData.elLaid === rec.id) return;
      bench.userData.elLaid = rec.id;
      const lay = (o, spot) => { bench.add(o); o.position.set(EL_SPOT[spot][0], EL_TOP, EL_SPOT[spot][1]); EL_ON_BENCH[spot] = o; };
      if (!elFindBoard()) { const b = elNewBoard(); elBoardStage(b, { milled: true, parts: b.userData.parts.length }); lay(b, 'board'); }
      if (!EL_ON_BENCH.panel || EL_ON_BENCH.panel.parent !== bench) lay(elPanelPiece(), 'panel');
    }
// A copper blank or an acrylic offcut he brought, as the machine's own piece where he lays it (hidden: it shows as
// he lets go). The stack's piece is the one he took.
function elStockPiece(kind, w, d) {
      const g = new THREE.Group();
      mmBox(g, w, kind === 'sheets' ? 0.004 : 0.006, d, kind === 'sheets' ? 'glass' : 'copper', 0, 0, 0);
      return g;
    }

async function pcbMillStep(ctx) {
      const m = ctx.model, u = m.userData, hood = SMT_SET.pcbmill(u);
      // (a board already on the mill, from a reload, is milled on; else he lays the blank he carried on the bed)
      let b = elFindBoard();
      if (b && b.parent !== m) b = null;
      if (!b) {
        elSay(ctx, 'Laying the blank in the mill');
        await smtOpen(ctx, hood, 0, 1);
        b = elNewBoard();
        b.position.set(0, u.plate.y, u.plate.z);
        m.add(b);
        if (wshHolding()) await wshPut(b);
        await smtOpen(ctx, hood, 1, 0);
      }
      useWorkshopSupply('pcbs', 1, 'PCB milling');
      useWorkshopSupply('millBits', 1, 'PCB milling');
      await machineStep(ctx, 'Milling the traces', 6000, (k, t) => {
        smtMove(u.gantry, Math.sin(t * 3.1) * u.travel.x * SMT_U);
        smtMove(u.head, 0, 0, Math.sin(t * 4.7) * u.travel.z * SMT_U);
        b.children[0].material = mmMat(k > 0.5 ? 'pcb' : 'copper');
      }, 'Isolation milling: the copper between the traces comes away.');
      if (wshLeaving()) return;   // (it mills on by itself; he comes back for the board)
      await elMillTake(ctx, b);
      machineSkill('pcbmill', 3);
    }
async function elMillTake(ctx, b) {
      const u = ctx.model.userData, hood = SMT_SET.pcbmill(u);
      smtMove(u.gantry); smtMove(u.head);
      elBoardStage(b, { milled: true });
      elSay(ctx, 'Taking the board off the mill');
      await smtOpen(ctx, hood, 0, 1);
      await elTake(ctx, b);
      // (the hood comes down by itself on its dampers behind his hands: he has the board in them)
      await ctx.animate(900, k => hood(SMT_LID_FAR * (1 - k)));
    }

// The laser: the offcut laid on the honeycomb bed with the lid up, the lid shut, the beam traces the part's outline
// (the kerf shows behind it), the lid up again and the cut part lifted out. w, d: the part's size (units)
async function laserStep(ctx, name, { w = 0.19, d = 0.06 } = {}) {
      const m = ctx.model, u = m.userData;
      const lidTo = (a, b) => smtOpen(ctx, SMT_SET.laser(u), a, b, 900);
      // the sheet's place on the bed: toward its front, in his reach
      const at = { x: 0, y: u.plate.y, z: u.plate.z };
      const sheet = elStockPiece('sheets', 0.24, 0.16);
      sheet.position.set(at.x, at.y, at.z);
      elSay(ctx, 'Laying the acrylic in the laser cutter');
      await lidTo(0, 1);
      m.add(sheet);
      if (wshHolding()) await wshPut(sheet); else sheet.visible = true;
      useWorkshopSupply('acrylic', 1, 'Laser cutting');
      await lidTo(1, 0);
      // the outline, and the kerf along it
      const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]];
      const kerf = pts.slice(1).map(([x1, z1], i) => {
        const [x0, z0] = pts[i];
        const seg = mmBox(sheet, Math.max(0.003, Math.abs(x1 - x0)), 0.0045, Math.max(0.003, Math.abs(z1 - z0)), 'dark', (x0 + x1) / 2, 0, (z0 + z1) / 2);
        // (its own size is its scale, a unit box: set to 1 while it was cut, the cut line stood 62 cm high, through the lid and him)
        const full = seg.scale.clone();
        seg.scale.set(0.001, full.y, 0.001);
        return { seg, full, x0, z0, x1, z1 };
      });
      // (a small step back first: right at the machine the grip is above his shoulders, his elbows were up at his ears)
      await elStepBack(ctx, m, smtSize('laser').d / 2 + SMT_STAND + 0.32);   // (at 0.2 the shut lid's edge was 6 cm in his chin)
      // while it cuts: his hands on the shut lid's grip, watching through it. About 4 game min (JOB_TIMES 'laser.cut'; the
      // laser job's own WS_CYCLES.laser cycle takes over there)
      const watch = wshHands(() => { const l = smtMark(m, 'handle', -0.09), r = smtMark(m, 'handle', 0.09); return l && r ? wshPair(l, r) : null; });
      try { await machineStep(ctx, 'Laser cutting the acrylic', elGameMin(4), (k, t) => {
        const f = Math.min(0.9999, k) * kerf.length, i = Math.floor(f), s = f - i;
        kerf.forEach((K, j) => {
          const p = j < i ? 1 : j === i ? s : 0;
          const along = Math.abs(K.x1 - K.x0) > Math.abs(K.z1 - K.z0);
          K.seg.scale.set(along ? Math.max(0.001, K.full.x * p) : K.full.x, K.full.y, along ? K.full.z : Math.max(0.001, K.full.z * p));
          K.seg.position.set(along ? K.x0 + (K.x1 - K.x0) * p / 2 : K.x0, 0, along ? K.z0 : K.z0 + (K.z1 - K.z0) * p / 2);
        });
        const K = kerf[Math.min(i, kerf.length - 1)];
        smtMove(u.gantry, K.x0 + (K.x1 - K.x0) * s);
        smtMove(u.head, 0, 0, K.z0 + (K.z1 - K.z0) * s);
        wsGlowSet(u.beam, Math.random() > 0.15 ? 1 : 0.2);
      }, 'The beam is invisible, so the lid stays shut. Smells like hot plastic.'); } finally { watch(); }
      wsGlowSet(u.beam, 0);
      smtMove(u.gantry); smtMove(u.head);
      await elBackToStand(ctx);
      kerf.forEach(K => { K.seg.scale.copy(K.full); K.seg.position.set((K.x0 + K.x1) / 2, 0, (K.z0 + K.z1) / 2); });
      await lidTo(0, 1);   // (it was called with an angle and a time: the lid spun 86 times round, his hands after its grip, BUG-309)
      // the part, cut free inside the kerf, lifted out of the skeleton
      const part = new THREE.Group();
      mmBox(part, w - 0.004, 0.0042, d - 0.004, 'glass', 0, 0, 0);
      part.position.set(at.x, at.y + 0.0004, at.z);
      m.add(part);
      ctx.say(`Lifting ${wsWhat(name)} out of the sheet`);
      await elTake(ctx, part);
      if (part.parent) part.parent.remove(part);
      await lidTo(1, 0);
      // (the skeleton goes in the offcut bin under the lid while it is shut)
      m.remove(sheet);
      machineSkill('laser', 3);
      return part;
    }

// Collecting an unattended cycle (js/machines.js wsCollectCycle, plan.collect): the board off the mill into his
// hands, or the placer finishing and the board riding to its out-feed
async function elCollect(ctx, title, at, rec = null) {
      elSay(ctx, title);
      let b = elFindBoard();
      if (at === 'pcbmill') {
        if (b) await elMillTake(ctx, b);
        return;
      }
      if (rec && /^The line runs/.test(rec.title || '')) {
        // (the whole line has run: the board waits at the oven's far end, also after a reload)
        if (!b) b = elNewBoard();
        elLineAt(b, 1);
        await elAtConsole(ctx, 'Looking at the line\'s screen', 1500);
        ['paste', 'pnp', 'reflow'].forEach(k => machineSkill(k, 2));
        return;
      }
      if (at === 'pnp' && b && b.parent === ctx.model) {
        elBoardStage(b, { paste: true, parts: b.userData.parts.length });
        await ctx.animate(800, k => boardThrough(ctx.model, b, 0.5 + k * 0.5));
      }
      if (at === 'reflow' && b && b.parent === ctx.model) {
        elReflowAt(ctx.model, b, 1);
        elReflowDone(ctx.model, b);
      }
    }
// His hands at a line machine's keyboard for a moment
async function elAtConsole(ctx, title, ms, speech = null) {
      ctx.say(title, speech);
      const free = wshHands(() => { const l = smtMark(ctx.model, 'console', -0.08), r = smtMark(ctx.model, 'console', 0.08); return l && r ? wshPair(l, r) : null; });
      try { await ctx.wait(ms); } finally { free(); }
    }
// The whole line's run at part k (0..1) of its 19 game min: printed (1), over the belt, placed (10), into the oven, baked
// (8), out at its far end. All of it from k alone, so a reload shows it where it has got to.
const EL_LINE = { print: 0.055, place: 0.075, placed: 0.56, bake: 0.585, done: 0.985 };
function elLineBelt(b, from, to, k) {
      const A = from.userData, B = to.userData, gap = (to.position.x - B.w / 2 - 0.05) - (from.position.x + A.w / 2 + 0.05);
      if (b.parent !== from) { from.attach(b); b.rotation.set(0, 0, 0); }
      b.position.set(A.w / 2 + 0.05 + gap * k, A.railY, A.railZ);
    }
function elLineAt(b, k, t = 0) {
      const P = wsModels.paste, J = wsModels.pnp, O = wsModels.reflow, L = EL_LINE;
      if (!P || !J || !O || !b) return;
      b.userData.lineK = k;
      const on = m => { if (b.parent !== m) { m.add(b); } b.rotation.set(0, 0, 0); };
      const n = b.userData.parts.length, idle = m => { if (m.userData.tower) mmSetTower(m.userData.tower, 'idle'); }, run = m => { if (m.userData.tower && m.userData.tower.userData.mode !== 'run') mmSetTower(m.userData.tower, 'run'); };
      if (k < L.print) { on(P); run(P); elBoardStage(b, { milled: true }); elPrintAt(P, b, k / L.print); }
      else if (k < L.place) { idle(P); elPrintAt(P, b, 1); elLineBelt(b, P, J, (k - L.print) / (L.place - L.print)); }
      else if (k < L.placed) { on(J); idle(P); run(J); const c = (k - L.place) / (L.placed - L.place); elBoardStage(b, { paste: true, parts: 0 }); boardThrough(J, b, c < 0.05 ? c * 10 : c > 0.95 ? 0.5 + (c - 0.95) * 10 : 0.5); elPlaceAt(J, b, Math.max(0, Math.min(1, (c - 0.05) / 0.9)), t); }
      else if (k < L.bake) { idle(J); elBoardStage(b, { paste: true, parts: n }); elLineBelt(b, J, O, (k - L.placed) / (L.bake - L.placed)); }
      else {
        on(O); idle(J); elBoardStage(b, { paste: true, parts: n });
        const c = Math.min(1, (k - L.bake) / (L.done - L.bake));
        if (c < 1) { run(O); elReflowAt(O, b, c); } else { b.userData.paste.visible = false; O.userData.zones.forEach(z => wsGlowSet(z, 0)); idle(O); elAtExit(O, b); }
      }
    }
// On the belt past the oven, where he can get at it
function elExitX(u) { return u.w / 2 + 0.19 * SMT_U; }
function elAtExit(m, b) { const u = m.userData; b.position.set(elExitX(u), u.railY, u.railZ); }
const EL_EXIT = u => [u.w / 2 + 0.19 * SMT_U + 0.10, u.d / 2 + 0.10], EL_FEED = u => [-u.w / 2 - 0.20 * SMT_U, u.d / 2 + 0.10];
async function elTakeFromExit(ctx0, b) {
      const m = wsModels.reflow; if (!m || !b) return false;
      const ctx = { ...ctx0, model: m, def: WORKSHOP_MACHINES.reflow }, u = m.userData, [x, z] = EL_EXIT(u);
      elSay(ctx, 'Taking the board off the end of the line');
      await elWalkTo(ctx, m, x, z, x, u.railZ);
      return elTake(ctx, b);
    }
// The printer at part k of a print: the board in under the stencil, the blades over it, the board out
function elPrintAt(m, b, k) {
      const u = m.userData;
      boardThrough(m, b, k < 0.45 ? k / 0.45 * 0.5 : k < 0.8 ? 0.5 : 0.5 + (k - 0.8) / 0.2 * 0.5);
      const s = Math.max(0, Math.min(1, (k - 0.48) / 0.28));
      smtMove(u.squeegee, 0, 0, k > 0.45 && k < 0.8 ? (0.07 - s * 0.14) * SMT_U : 0);
      b.userData.paste.visible = k > 0.62;
    }
// The placer at part k: for each part the head goes to its tape at the front, picks, comes back and puts it down
function elPlaceAt(m, b, k, t = 0) {
      const u = m.userData, parts = b.userData.parts, n = parts.length, f = Math.min(n - 1e-6, k * n), i = Math.floor(f), c = f - i;
      parts.forEach((p, j) => { p.visible = j < i || (j === i && c > 0.9) || k >= 1; });
      const tape = (-0.532 + ((i * 2 + 1) % 20) * 0.056) * SMT_U, bx = b.position.x + parts[i].position.x, bz = parts[i].position.z;
      const go = c < 0.45 ? c / 0.45 : c < 0.55 ? 1 : 1 - (c - 0.55) / 0.45, e = k >= 1 || k <= 0 ? 0 : go * go * (3 - 2 * go), down = k > 0 && k < 1 && (Math.abs(c - 0.5) < 0.05 || c > 0.88);
      smtMove(u.head, bx + (tape - bx) * e, down ? -0.045 * SMT_U : 0, 0);
      smtMove(u.beam, 0, 0, bz + (0.20 * SMT_U - bz) * e);
    }
// The reflow oven's run: the board rides through its zones (k 0..1), the zones glow, the paste turns to joints
function elReflowAt(m, b, k) {
      const u = m.userData;
      boardThrough(m, b, Math.min(1, k / 0.97));
      if (k > 0.97) b.position.x += (elExitX(u) - b.position.x) * (k - 0.97) / 0.03;   // (out onto the belt where he takes it)
      u.zones.forEach(z => { const i = +z.parent.name.slice(5); wsGlowSet(z, i < 5 ? 0.3 + i * 0.14 : 0.08); });
      b.userData.paste.visible = k < 0.5;   // grey paste, then shiny joints under the parts
    }
function elReflowDone(m, b) {
      const u = m.userData;
      if (b) { elAtExit(m, b); b.userData.paste.visible = false; }
      u.zones.forEach(z => wsGlowSet(z, 0));
      mmSetTower(u.tower, 'idle');
      machineSkill('reflow', 2);
    }

// --- The whole line: a gadget from nothing ---------------------------------------------------------------
const GADGETS = [
  { key: 'weather', name: 'A homemade weather station', words: /weather/i, emoji: '🌦️', firmware: 'reads its wind cups, thermometer and barometer every minute' },
  { key: 'radio', name: 'A homemade FM radio', words: /radio|fm\b/i, emoji: '📻', firmware: 'tunes the FM band with a PLL tuner chip' },
  { key: 'controller', name: 'A homemade robot-friend controller', words: /controller|remote|robot/i, emoji: '🎮', firmware: 'talks to his robot friend over 2.4 GHz' },
  { key: 'console', name: 'A homemade game console', words: /console|game/i, emoji: '🕹️', firmware: 'runs little games he wrote himself' }
];

function gadgetFor(text) {
      return GADGETS.find(g => g.words.test(String(text || ''))) || null;
    }

// The printed enclosure: an open box (floor and four walls) the board drops into, 12 x 8 cm, 4 cm deep
const EL_BOX = { w: 0.19, h: 0.06, d: 0.13, t: 0.005 };
function elEnclosure(mat) {
      const g = new THREE.Group(), { w, h, d, t } = EL_BOX;
      mmBox(g, w, t, d, mat, 0, 0, 0);
      mmBox(g, w, h, t, mat, 0, 0, -d / 2 + t / 2);
      mmBox(g, w, h, t, mat, 0, 0, d / 2 - t / 2);
      mmBox(g, t, h, d, mat, -w / 2 + t / 2, 0, 0);
      mmBox(g, t, h, d, mat, w / 2 - t / 2, 0, 0);
      return g;
    }
// A soldering-iron or screwdriver pose over a point of a piece on the bench: tip on the point, the tool angled
// down toward it from his side (bench space)
function elToolOver(bench, piece, lx, ly, lz, wob = 0) {
      const p = piece.localToWorld(new THREE.Vector3(lx, ly, lz));
      const tip = bench.worldToLocal(p);
      return { tip: tip.add(new THREE.Vector3(Math.sin(wob) * 0.004, 0, 0)), dir: new THREE.Vector3(-0.15, -0.8, -0.55) };
    }

registerWorkshopMachine({
  key: 'pcbline', name: 'PCB line (paste, place, reflow, AOI)', short: 'electronics line', kind: 'electronics', floor: 2, emoji: '🔌', skill: 'Building electronics',
  teaches: ['esd', 'paste', 'pnp', 'reflow', 'aoi', 'wave', 'encbench'],
  wiki: ['Surface-mount technology', 'Reflow soldering', 'Wave soldering', 'Automated optical inspection'],
  learned: 'An SMT line prints solder paste through a stencil onto the bare board, a pick-and-place machine sets each part from its reel, a reflow oven melts the paste with a careful temperature profile, and AOI cameras check every joint. Through-hole parts are soldered from below, pin by pin, by a small fountain of molten solder after flux. ESD straps protect the chips.',
  needsFor: job => {
    const sla = /resin|sla|clear/i.test(job.make || '');
    return ['pcbs', 'millBits', 'solderPaste', 'stencil', 'reels', 'flux', 'solderBar', 'acrylic', ...(sla ? ['resin', 'ipa', 'gloves'] : ['filament']), 'esdStrap'];
  },
  words: [/pcb line|electronics|circuit board|weather station|radio|controller|game console|gadget|smt|pick.?and.?place|reflow|solder/i],
  products: GADGETS.map(g => g.name), makes: [/weather station|radio|controller|console/],
  plan(job) {
    const key = this.key;
    const made = state.workshop && state.workshop.made ? state.workshop.made.map(m => m.name) : [];
    const gadget = gadgetFor(job.make) || GADGETS.find(g => !made.includes(g.name)) || wsPick(GADGETS);
    const sla = /resin|sla|clear/i.test(job.make || '');
    let aoiFound = false;
    // the board where it is now (a reload rebuilds the machines: a board on the placer is shown again there)
    const board = () => elFindBoard();
    return {
      title: `Building ${plainItem(gadget.name).toLowerCase()}`, product: gadget.name, speech: `Wrist strap on. Today I'm building ${plainItem(gadget.name).toLowerCase()}.`,
      stops: [
        { floor: 2, key: 'esd', act: async ctx => {
          useWorkshopSupply('esdStrap', 0, 'ESD');
          const bench = ctx.model;
          await elStrap(ctx, true);
          await elDesign(ctx, bench, gadget);
          await elStrap(ctx, false);
          workshopState().programs.pcbline = { name: gadget.name, at: Date.now(), gcode: `// firmware for ${gadget.name}: ${gadget.firmware}` };
          await elBackToStand(ctx);
          await elTakeFromStack(ctx, 'blanks', 'Taking a copper-clad blank');
          return true;
        } },
        { floor: 2, key: 'pcbmill', act: async ctx => { await pcbMillStep(ctx); return true; } },
        // the line is loaded: the board on its first belt, fresh paste under the shutter
        { floor: 2, key: 'paste', act: async ctx => {
          const m = ctx.model, u = m.userData;
          await elFetchBoard(ctx);
          const b = board(), [fx, fz] = EL_FEED(u);
          if (b) {
            await elWalkTo(ctx, m, fx, fz, fx, u.railZ);
            m.attach(b); b.rotation.set(0, 0, 0);
            elBoardStage(b, { milled: true });
            b.position.set(fx, u.railY, u.railZ); b.updateMatrixWorld(true);
            elSay(ctx, 'Laying the board on the line\'s first belt');
            await wshPut(b);
          }
          await elBackToStand(ctx);
          useWorkshopSupply('solderPaste', 1, 'Paste printing');
          elSay(ctx, 'Pushing the shutter up');
          await smtOpen(ctx, SMT_SET.paste(u), 0, 1);
          {
            const at = s => smtMark(m, 'paste', s * 0.06), free = wshHands(() => { const l = at(-1), r = at(1); return l && r ? wshPair(l, r) : null; });
            // (upright, his chin up: only his arms go in under the shutter. Bent over it he had its window 15 cm in his forehead all the while)
            const T = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null, up = () => { keloBody.rotation.x = -0.1; keloHead.rotation.x = -0.05; }, over = { ...ctx, work: () => { if (T) T.pose = up; } };
            if (T) { T.pose = up; smtChinUp.on = true; }
            try { await machineStep(over, 'Spreading solder paste along the stencil', elGameMin(1), k => { if (u.paste) u.paste.scale.x = Math.max(0.05, k); }, 'A fat even bead, right across.'); } finally { free(); smtChinUp.on = false; if (T && T.pose === up) T.pose = null; }
          }
          await smtOpen(ctx, SMT_SET.paste(u), 1, 0);
          machineSkill('paste', 1);
          return true;
        } },
        // a full reel into the placer, then the whole line started from its keyboard: it runs by itself, he comes back
        { floor: 2, key: 'pnp', act: async ctx => {
          const m = ctx.model, u = m.userData;
          useWorkshopSupply('reels', 1, 'Pick and place');
          const b = board();
          if (!b) return true;
          await elLoadReel(ctx);
          await elAtConsole(ctx, 'Starting the line', 1500, 'Print, place, bake. It does the rest by itself.');
          if (b.parent === m) {
            // (a job saved with its board already in the placer)
            await machineStep(ctx, 'Placing the components from their reels', 5000, (k, t) => elPlaceAt(m, b, k, t));
            if (wshLeaving()) return true;
            await ctx.animate(800, k => boardThrough(m, b, 0.5 + k * 0.5));
            return true;
          }
          const x0 = b.position.x, P = b.parent;
          await ctx.animate(2200, k => { b.position.x = x0 + (-P.userData.w / 2 - 0.05 - x0) * k; });
          await machineStep(ctx, 'The line runs: print, place, bake', elGameMin(19), Object.assign((k, t) => elLineAt(b, k, t), { byClock: true }), 'Click-click-click: a part every fraction of a second.');
          if (wshLeaving()) return true;   // (it runs on by itself; the board comes out at the far end)
          elLineAt(b, 1);
          machineSkill('pnp', 2);
          return true;
        } },
        { floor: 2, key: 'reflow', act: async ctx => {
          const m = ctx.model, u = m.userData;
          const b = board();
          if (!b) return true;
          if (b.parent !== m) {
            // (a job saved between the placer and the oven, before the line ran in one go)
            elBoardStage(b, { paste: true, parts: b.userData.parts.length });
            await elRideOnto(ctx, b, m);
            mmSetTower(u.tower, 'run');
            // (8 game min, by itself: WS_CYCLES.pcbline; the ms here only if it is not a cycle)
            await machineStep(ctx, 'Reflow: preheat, soak, peak, cool', elGameMin(8), (k) => elReflowAt(m, b, k), 'The paste goes grey, then shiny: every joint wets at once.');
            if (wshLeaving()) return true;   // (it bakes on by itself; the board comes out at the far end)
            elReflowDone(m, b);
          }
          await elTakeFromExit(ctx, b);
          return true;
        } },
        { floor: 2, key: 'aoi', act: async ctx => {
          const m = ctx.model, u = m.userData, door = SMT_SET.aoi(u);
          await elFetchBoard(ctx);
          const b = board();
          if (!b) return true;
          await elBackToStand(ctx);
          // the window up, the table out to him, the board on it, back in, the window down
          const slide = async (a, z) => ctx.animate(900, k => smtMove(u.table, 0, 0, (a + (z - a) * k * k * (3 - 2 * k)) * 0.46 * SMT_U));
          await smtOpen(ctx, door, 0, 1);
          await slide(0, 1);
          m.attach(b); b.rotation.set(0, 0, 0);
          b.position.set(0, 0.994 * SMT_U, 0.46 * SMT_U); b.updateMatrixWorld(true);
          u.table.attach(b);
          elSay(ctx, 'Laying the board on the AOI\'s table');
          await wshPut(b);
          await slide(1, 0);
          await smtOpen(ctx, door, 1, 0);
          aoiFound = Math.random() < Math.max(0.1, 0.45 - machineLevel(key) * 0.06);
          await machineStep(ctx, 'AOI cameras checking every joint', elGameMin(1), (k, t) => {   // (about 1 game min)
            smtMove(u.cam, Math.sin(t * 1.9) * 0.04, 0, Math.sin(t * 0.7) * 0.03);
            wsGlowSet(u.ring, 0.8);
          }, aoiFound ? 'AOI flagged one resistor standing on end: a tombstone. I\'ll fix it at the bench.' : 'AOI: all joints pass.');
          wsGlowSet(u.ring, 0); smtMove(u.cam);
          await smtOpen(ctx, door, 0, 1);
          await slide(0, 1);
          elSay(ctx, 'Taking the board out of the AOI');
          await elTake(ctx, b);
          await slide(1, 0);
          await ctx.animate(700, k => door(1 - k));
          if (await elScopeCheck(ctx, b, aoiFound)) aoiFound = false;
          machineSkill('aoi', 2);
          return true;
        } },
        { floor: 2, key: 'wave', act: async ctx => {
          const m = ctx.model, u = m.userData;
          useWorkshopSupply('flux', 1, 'Selective soldering');
          useWorkshopSupply('solderBar', 1, 'Selective soldering');
          await elFetchBoard(ctx);
          const b = board();
          if (!b) return true;
          await elBackToStand(ctx);
          if (u.lid && u.lid.rotation.x > EL_SOLDER.open + 0.01 && !wshHolding()) await elSolderLid(ctx, true);
          m.attach(b); b.rotation.set(0, 0, 0);
          b.position.set(...EL_SOLDER.board); b.updateMatrixWorld(true);
          elSay(ctx, 'Laying the board in the solder machine');
          await wshPut(b);
          await elSolderLid(ctx, false);
          try {
            await machineStep(ctx, 'Soldering the pins from below', elGameMin(2), k => elSolderAt(u, k), 'A little fountain of solder, pin after pin.');   // (about 2 game min, fluxer to cooling)
          } finally { if (u.pot) u.pot.position.copy(u.pot.userData.home); }
          await elSolderLid(ctx, true);
          await elTake(ctx, b);
          machineSkill('wave', 2);
          return true;
        } },
        // the soldered board onto the bench, and an acrylic offcut for the front panel off its stack
        { floor: 2, key: 'esd', act: async ctx => {
          await elSetOnBench(ctx, 'board', 'Laying the board on the bench', board());
          await elTakeFromStack(ctx, 'sheets', 'Taking an acrylic offcut for the front panel');
          return true;
        } },
        { floor: 2, key: 'laser', act: async ctx => { await laserStep(ctx, 'front panel', { w: EL_BOX.w, d: EL_BOX.h }); return true; } },
        { floor: 2, key: 'esd', act: async ctx => {
          await elSetOnBench(ctx, 'panel', 'Laying the front panel on the bench', elPanelPiece());
          return true;
        } },
        { floor: 2, key: 'encbench', act: async ctx => {
          const m = ctx.model;
          const printer = sla ? m.userData.sla : m.userData.fdm;
          const pu = printer.userData;
          const W = (o, x, y, z) => wshWorld(o, x, y, z);
          if (sla) {
            useWorkshopSupply('gloves', 1, 'SLA enclosure');
            await nitrileFor(ctx, 'encbench', 'Resin is nasty on skin: nitrile gloves first.');
            useWorkshopSupply('resin', 1, 'Enclosure');
            useWorkshopSupply('ipa', 1, 'Washing SLA enclosure');
          } else useWorkshopSupply('filament', 30, 'Enclosure');
          // he works in front of the printer he uses (the bench's left or right half; from its middle the scraper's
          // work was 18-23 cm out of reach live)
          await elWalkTo(ctx, m, printer.position.x, 0.58, printer.position.x, 0);
          // loading the material, 1 game min of his work: the filament pinched off the spool's run and pushed down
          // into the extruder, the spool turning as it pays out; or the resin cartridge seated
          {
            let tt = 0;
            const free = wshHands(() => sla ? { l: W(printer, -0.05, 0.38, -0.17), r: W(printer, 0.05, 0.38, -0.17) }
              : { l: W(printer, 0.0, 0.5, 0.03), r: W(pu.head, 0, 0.07 - ((tt * 0.8) % 1) * 0.02, -0.005) });
            try {
              await machineStep(ctx, sla ? 'Seating the resin cartridge' : 'Loading the filament', elGameMin(1), (k, t) => { tt = t; if (!sla && pu.spool) pu.spool.rotation.x = -t * 0.4; }, sla ? 'Shake it, seat it, the tank fills itself.' : 'Feed it in until it comes out of the nozzle.');
            } finally { free(); }
          }
          const box = elEncPrint(m, sla, 0);
          // (it prints by itself: WS_CYCLES.pcbline, about 2 game h, JOB_TIMES 'additive.print.small'; he leaves it
          // and comes back to take it off; the ms here only if it is not a cycle)
          await machineStep(ctx, `Printing the enclosure on the ${sla ? 'SLA' : 'FDM'} printer`, elGameMin(120), (k, t) => elEncPrintAt(m, sla, box, k, t));
          await nitrileDone(ctx, wshLeaving() ? null : 'encbench');
          if (wshLeaving()) return true;
          await elEncTakeOff(ctx, sla);
          machineSkill('encbench', 2);
          return true;
        } },
        // put together at the bench: the enclosure down, the board into it, the panel on its front, screws in
        { floor: 2, key: 'esd', act: async ctx => {
          const bench = ctx.model;
          const box = elEnclosure(sla ? 'greyResin' : 'orange');
          box.userData.elBox = true;
          await elSetOnBench(ctx, 'box', 'Setting the enclosure down', placeProduct(box));
          await elStrap(ctx, true);
          const b = board(), panel = EL_ON_BENCH.panel;
          const iron = bench.userData.wshTools && bench.userData.wshTools['soldering-iron'];
          const driver = bench.userData.wshTools && bench.userData.wshTools['precision-driver'];
          if (aoiFound && b) {
            const r = b.userData.parts[1] || b.userData.parts[0];
            await wshUseTool(ctx, iron, {
              title: 'Reworking the tombstoned resistor', ms: elGameMin(1),   // (1 game min more when AOI flagged one)
              work: (k, t) => elToolOver(bench, b, r.position.x, 0.012, r.position.z, t * 9),
              other: () => b.localToWorld(new THREE.Vector3(-0.07, 0.01, 0.04)),
              speech: 'A dab of the iron on each end and it lies down flat.'
            });
          }
          // the board into the enclosure
          if (b) {
            elSay(ctx, 'The board into the enclosure');
            await elTake(ctx, b);
            box.attach(b); b.rotation.set(0, 0, 0);
            b.position.set(0, EL_BOX.t + 0.006, 0);
            b.updateMatrixWorld(true);
            await wshPut(b);
          }
          // the front panel onto its front
          if (panel) {
            elSay(ctx, 'Fitting the front panel');
            await elTake(ctx, panel);
            box.attach(panel);
            panel.rotation.set(-Math.PI / 2, 0, 0);
            panel.position.set(0, 0.002, EL_BOX.d / 2 + 0.003);
            panel.updateMatrixWorld(true);
            await wshPut(panel);
          }
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          await wshUseTool(ctx, driver, {
            title: 'Screwing the lid shut', ms: elGameMin(2),
            work: (k, t) => { const [cx, cz] = corners[Math.min(3, Math.floor(k * 4))]; return elToolOver(bench, box, cx * (EL_BOX.w / 2 - 0.012), EL_BOX.h, cz * (EL_BOX.d / 2 - 0.012), t * 6); },
            other: () => box.localToWorld(new THREE.Vector3(-EL_BOX.w / 2, EL_BOX.h * 0.5, 0)),
            speech: 'Board in, panel on, four little screws.'
          });
          // flashing, 1 game min: the programmer's plug taken off the bench and pressed onto the gadget's header,
          // one hand holding the gadget; the programmer's LED blinks while it writes
          await elFlash(ctx, bench, box);
          await elStrap(ctx, false);
          // testing, 2 game min: at the test bench; without one, the gadget in both hands, turned to look at it working
          if (!(await elTestIt(ctx, box, gadget))) {
            const free = wshHands(() => ({ l: box.localToWorld(new THREE.Vector3(-EL_BOX.w / 2, EL_BOX.h * 0.6, 0)), r: box.localToWorld(new THREE.Vector3(EL_BOX.w / 2, EL_BOX.h * 0.6, 0)) }));
            try { await machineStep(ctx, `Testing ${plainItem(gadget.name).toLowerCase()}`, elGameMin(2), (k, t) => { box.rotation.y = Math.sin(t * 0.7) * 0.12; }, `It works! ${gadget.emoji}`); } finally { free(); box.rotation.y = 0; }
          }
          if (b) b.userData.elBoard = false;   // (finished: part of the gadget now, not the next job's board)
          return true;
        } }
      ],
      collect: (ctx, title, rec) => rec && rec.stopKey === 'encbench' ? (elSay(ctx, title), elEncTakeOff(ctx, sla)) : elCollect(ctx, title, rec && rec.stopKey, rec),
      cleanup: wshLetGo,
      finish: () => { addMadeThing(gadget.name, 'electronics line', { gadget: true, emoji: gadget.emoji }); machineSkill(key, 8); }
    };
  }
});

// A board in an unattended cycle (the mill milling, the placer placing) shown on its machine as far as it has
// got, also after a reload (the machines are built again without it). Read once a second.
function elCycleShow() {
      if (typeof wsModels === 'undefined' || typeof workshopState !== 'function') return;
      const w = workshopState();
      for (const rec of (w.cycles || [])) {
        const at = rec.key === 'pcbmill' ? 'pcbmill' : rec.key === 'pcbline' ? rec.stopKey : null;
        if (at === 'encbench') elBenchLaid(rec);
        if (at === 'encbench' && wsModels.encbench) {
          // (the enclosure printing by itself, as far as it has got)
          const sla = /resin|sla|clear/i.test((rec.job && rec.job.make) || '');
          if (typeof wsCycleLive !== 'undefined' && wsCycleLive.has(rec.id) && wsCycleRun && !wsCycleRun.leave) continue;
          const k = rec.durMs ? Math.max(0, Math.min(1, 1 - wsCycleLeft(rec) / rec.durMs)) : 1;
          const box = elEncPrint(wsModels.encbench, sla, k);
          elEncPrintAt(wsModels.encbench, sla, box, k, Date.now() / 1000);
          continue;
        }
        if (at !== 'pcbmill' && at !== 'pnp' && at !== 'reflow') continue;
        const m = wsModels[at];
        if (!m) continue;
        const host = m, line = /^The line runs/.test(rec.title || '');
        if (line && !(wsModels.paste && wsModels.reflow)) continue;   // (the floor is still being built, a machine a frame)
        let b = elFindBoard();
        const fresh = !b;   // (just drawn again, the floor was built anew: shown where it has got to at once, also while he comes for it)
        if (!b) {
          b = elNewBoard();
          host.add(b);
          if (at === 'pcbmill') b.position.set(0, host.userData.plate.y, host.userData.plate.z); else boardThrough(m, b, at === 'reflow' ? 0 : 0.5);
        }
        if ((!line && b.parent !== host) || (!fresh && typeof wsCycleLive !== 'undefined' && wsCycleLive.has(rec.id) && wsCycleRun && !wsCycleRun.leave)) continue;
        const k = rec.durMs ? Math.max(0, Math.min(1, 1 - wsCycleLeft(rec) / rec.durMs)) : 1;
        // (what he watched ran a little ahead of the clock: the board waits there for it, it never goes back)
        if (line) elLineAt(b, fresh ? k : Math.max(k, b.userData.lineK || 0), Date.now() / 1000);
        else if (at === 'pcbmill') elBoardStage(b, { milled: k > 0.5 });
        else if (at === 'reflow') { elBoardStage(b, { paste: true, parts: b.userData.parts.length }); elReflowAt(m, b, k); if (k >= 1) m.userData.zones.forEach(z => wsGlowSet(z, 0)); }
        else elBoardStage(b, { paste: true, parts: Math.floor(k * b.userData.parts.length) });
      }
    }
// The board on the running line goes with every frame while floor 2 shows, and the frame the floor shows again it is where the line has
// got to: drawn anew once a second it stood where he had left it and was somewhere else at once (BUG-320)
let elFloorSeen = false;
function elLineFrame() {
      const seen = typeof wsFloor2 !== 'undefined' && Boolean(wsFloor2 && wsFloor2.visible), was = elFloorSeen;
      elFloorSeen = seen;
      if (!seen || (was && !(workshopState().cycles || []).some(r => r.key === 'pcbline' && /^The line runs/.test(r.title || '') && wsCycleLeft(r) > 0))) return;
      try { elCycleShow(); } catch (e) {}
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(elLineFrame);
if (typeof setInterval === 'function') { const t = setInterval(() => { try { elCycleShow(); } catch (e) {} }, 1000); if (t && typeof t.unref === 'function') t.unref(); }

// --- Using what he built ---------------------------------------------------------------------------------
function ownedGadgets() {
      return ownedItemNames().filter(n => /\bhomemade\b/i.test(n) && Boolean(gadgetFor(n)));
    }

function useWorkshopGadget(name) {
      const owned = ownedGadgets();
      const target = owned.find(n => n.toLowerCase() === String(name || '').toLowerCase())
        || (name && gadgetFor(name) ? owned.find(n => gadgetFor(n) === gadgetFor(name)) : null);
      const g = target ? gadgetFor(target) : null;
      if (!g || !target) return false;
      const w = workshopState();
      w.gadgetUses = (w.gadgetUses || 0) + 1;
      let speech = '', diary = '';
      if (g.key === 'weather') {
        const wx = typeof weatherSummaryForAI === 'function' ? weatherSummaryForAI() : 'calm';
        const wind = typeof windSummaryForAI === 'function' ? windSummaryForAI() : 'light';
        speech = `My weather station says: ${wx}; wind ${wind}.`.slice(0, 220);
        diary = `I checked the weather station I built. ${speech}`;
        w.weatherLog = [{ at: Date.now(), wx, wind }, ...(w.weatherLog || [])].slice(0, 10);
        state.wonderLevel = Math.min(100, state.wonderLevel + 4);
      } else if (g.key === 'radio') {
        speech = wsPick(['Tuned in to a station from Kelowna. Music!', 'Static... then a jazz station. My radio works!', 'The news says it\'s a nice day in the valley.']);
        diary = 'I listened to the FM radio I built myself. It picks up stations from all over the valley.';
        if (typeof playEmote === 'function') playEmote('dance');
        state.happiness = Math.min(100, state.happiness + 6);
      } else if (g.key === 'controller') {
        const friend = state.unlockedFeatures && state.unlockedFeatures.friend;
        speech = friend ? 'Calling my robot friend with the controller I built... it waved back!' : 'The controller pairs and blinks, waiting for a robot friend to talk to.';
        diary = speech;
        if (typeof playEmote === 'function') playEmote('wave');
        state.happiness = Math.min(100, state.happiness + 4);
      } else {
        speech = wsPick(['One more level of my own game. I keep beating my high score!', 'Playing the game I wrote on the console I built. Ha!']);
        diary = 'I played a game on the console I built, running games I wrote myself.';
        state.happiness = Math.min(100, state.happiness + 7);
        state.calmLevel = Math.min(100, state.calmLevel + 5);
      }
      state.moodEmoji = g.emoji;
      state.moodTitle = `Using my ${plainItem(target).replace(/^homemade\s+/i, '').toLowerCase()}`.slice(0, 80);
      state.speechBubble = speech;
      state.diaryEntries.unshift({ time: 'Using Something I Built', location: currentPlaceLabel(), mood: `${g.emoji} ${state.moodTitle}`.slice(0, 80), vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '', text: `Dear Diary, ${diary}` });
      if (typeof gainSkill === 'function') gainSkill('ws-pcbline', 'Building electronics', 1);
      renderAllUI();
      return true;
    }

function gadgetChance() {
      return ownedGadgets().length ? 0.06 : 0;
    }

function useGadgetOnMyOwn() {
      const list = ownedGadgets();
      return list.length ? useWorkshopGadget(wsPick(list)) : false;
    }

// "Use" from the AI (useItem) or takeOut also reaches gadgets: they work for what they are for
if (typeof PURPOSE_WORDS !== 'undefined') PURPOSE_WORDS.unshift([/weather station|listen to (my |the )?radio|play (on )?(my |the )?console/i, 'gadget']);
