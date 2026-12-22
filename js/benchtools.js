// Kelo-bot-1 — js/benchtools.js
// Cutting and drilling for a big build at the work bench (js/assembly.js buildNextSubAssembly, js/workbench.js). He brings
// the board over with the tool lying on it, sets it down on the bench on its two blocks, takes the tool by its own grips,
// works on the board with it, lays it back and takes board and tool to the build again. Before, any tool hung in his fist by
// the general carry, a second drawn one was in his other hand, and he cut thin air.
// Metres in a tool's own frame: its front (blade, bit) toward +x, standing on y = 0. Moved by js/woodtools.js woodToolAt.
const BENCH_BOARD = { l: 1.1, w: 0.24, t: 0.019, block: 0.07, z: 0.27 };   // (z: in front of the bench top's middle, units)
const BENCH_TOOLS = {
  circ: { re: /circular saw/i, item: 'Circular saw', grips: [[-0.04, 0.18, -0.05], [0.07, 0.15, -0.05]] },
  jig: { re: /jig ?saw/i, item: 'Jigsaw', foot: 0.058, grips: [[-0.02, 0.21, 0]] },
  router: { re: /^(?!.*(table|cnc)).*\brouter\b(?! bits?)/i, item: 'Router', grips: [[-0.085, 0.09, 0], [0.085, 0.09, 0]] },
  drill: { re: /^(?!.*(press|bits?)).*\bdrill\b/i, item: 'Cordless drill', drawn: true, tip: 0.23, axis: 0.215, grips: [[-0.025, 0.12, 0]] },
  // the iron out of its holder in his right hand, the reel of solder in his left
  iron: { verbs: ['solder', 'wire'], re: /solder(ing)? ?(iron|station)/i, item: 'Soldering iron', make: () => benchIronMake(), tip: 0.2, grips: [[0.045, 0.012, 0]] },
  // the two machines on their own bench: what goes over to them in his hands is the piece
  press: { re: /drill press/i, item: 'A bar to drill', make: () => benchPieceMake(benchPieceFor('bar')), at: 'press', grips: [[-0.09, 0.02, 0], [0.09, 0.02, 0]] },
  saw: { verbs: ['cut'], re: /^(?!.*metal).*band ?saw/i, item: 'A piece to saw', make: () => benchPieceMake(benchPieceFor('board')), at: 'saw', grips: [[-0.055, 0.015, 0.11], [0.055, 0.015, 0.11]] }
};
let benchJob = null;   // { kit, tool, kind, O, f, t0, hands, off, working } while the board is on the bench
// Which of these tools a step at the bench is worked with (null: a chop saw, welding...)
function benchToolKind(step, tool, spot) {
      if (!step || !tool || !spot || !spot.bench || typeof WORK_BENCH === 'undefined' || spot.locKey !== WORK_BENCH.locKey) return null;
      return Object.keys(BENCH_TOOLS).find(k => (BENCH_TOOLS[k].verbs || ['cut', 'drill']).includes(step.verb) && BENCH_TOOLS[k].re.test(String(tool.name || ''))) || null;
    }
// Where the tools lie: on the board's two ends, a third on the bench behind it
const BENCH_SLOTS = [[-0.33, 1, 0], [0.30, 1, 0], [-0.36, 0, -0.24], [0.02, 0, -0.26]];
// The board on its two blocks, the tools for this part of the build lying on it (metres; the group at 1.6 units a metre)
function benchKitMake(kinds) {
      const B = BENCH_BOARD, inner = new THREE.Group(), out = new THREE.Group();
      const look = new THREE.MeshStandardMaterial({ color: 0xcfa873, roughness: 0.8 });
      if (typeof finishMaterial === 'function') finishMaterial(look, 'wood');
      const box = (l, h, w, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), look); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = true; inner.add(m); return m; };
      [-1, 1].forEach(s => box(0.05, B.block, B.w * 0.9, s * (B.l / 2 - 0.08), B.block / 2));
      const board = box(B.l, B.t, B.w, 0, B.block + B.t / 2);
      const tools = {};
      kinds.slice(0, BENCH_SLOTS.length).forEach((kind, i) => {
        const T = BENCH_TOOLS[kind], S = BENCH_SLOTS[i], node = new THREE.Group(), model = T.make ? T.make() : T.drawn ? cordlessDrillModel() : buildItemModel3D(T.item, { label: false });
        model.scale.setScalar(1);
        node.add(model);
        node.position.set(S[0], S[1] ? B.block + B.t : 0, S[2]);
        inner.add(node);
        tools[kind] = { node, p: node.position.clone(), q: node.quaternion.clone() };
        if (kind === 'iron') benchSolderThings(inner, tools, S);
      });
      inner.scale.setScalar(WOOD_U);
      out.add(inner);
      out.name = 'benchKit';
      out.userData = { ownSize: true, benchKit: true, board, tools, reel: tools.iron && tools.iron.reel };
      return out;
    }
function benchKitIn(o) { let k = null; if (o) o.traverse(c => { if (!k && c.userData && c.userData.benchKit) k = c; }); return k; }
// Into his hands as he sets off for the bench
// (kinds: every tool the bench steps of this part want; the board he left there last time does if they lie on it)
function benchKitCarry(kinds) {
      if (typeof setCarriedObject !== 'function') return;
      // (cut or notched already: this part has its own tubes)
      if (benchJob && kinds.every(k => benchJob.kit.userData.tools[k] && !benchJob.kit.userData.tools[k].used)) { setCarriedObject(null); return; }
      if (benchJob) benchKitGone();
      const has = benchKitIn(typeof carriedObject !== 'undefined' ? carriedObject : null);
      if (has && kinds.every(k => has.userData.tools[k])) return;
      setCarriedObject(benchKitMake(kinds));
    }
function benchKitSpot() { const c = workBenchTopCenter(); return { x: c.x, y: c.y, z: c.z + BENCH_BOARD.z }; }
// At the bench: the board set down, the tool in his hands and at work (until benchToolRest)
// (ms: how long the step takes, for the work that has an end: js/metalbench.js)
async function benchToolWork(kind, kinds = [kind], ms = 60000) {
      if (benchJob && !benchJob.kit.userData.tools[kind]) benchKitGone();
      if (!benchJob) {
        const at = benchKitSpot();
        let kit = benchKitIn(typeof carriedObject !== 'undefined' ? carriedObject : null);
        if (kit && kit.userData.tools[kind]) {
          let lies = null;
          setCarriedObject(null, 0, { to: at, placed: o => { lies = o; } });
          await keloHandoffSettled();
          kit = benchKitIn(lies);
          if (!kit) return false;
          if (lies.parent !== scene) scene.attach(lies);
          benchJob = { kit, root: lies };
        } else {
          // (the page was loaded again with him at the bench: board and tool lie there)
          setCarriedObject(null);
          kit = benchKitMake(kinds);
          kit.position.set(at.x, at.y, at.z);
          scene.add(kit);
          benchJob = { kit, root: kit };
        }
      }
      // (a step in, his toes under the bench's edge: from where he set the board down his hands stopped 20-40 cm short, live)
      const near = { x: WORK_BENCH.x, z: WORK_BENCH.z - 0.5 };
      if (Math.hypot(state.botPos.x - near.x, state.botPos.z - near.z) > 0.08) {
        state.targetPos = near;
        const there = await waitForArrival(4000);
        // (not there: he works on only if the bench is still in front of him)
        if (!there && Math.hypot(state.botPos.x - near.x, state.botPos.z - near.z) > 0.6) return false;
        state.botRotY = WORK_BENCH.face;
      }
      if (typeof metalGlassesGo === 'function') { state.botRotY = WORK_BENCH.face; await metalGlassesGo(true); }
      const J = benchJob, u = J.kit.userData, T = BENCH_TOOLS[kind], b = new THREE.Box3();
      J.lever = J.near = null; J.live = J.letGo = J.phase = J.through = J.depth = J.held2 = J.holes = undefined; J.total = ms / 1000; J.reel = kind === 'iron' ? u.reel : null;
      J.kind = kind; J.tool = u.tools[kind].node; J.rest = u.tools[kind]; J.f = WORK_BENCH.face;
      b.setFromObject(u.board);
      J.O = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
      J.w = b.max.z - b.min.z;
      const l = new THREE.Vector3(), r = new THREE.Vector3();
      // (a thick piece: his palms on top of it, not his fingers through it)
      let grips = T.grips; J.tool.traverse(o => { if (o.userData.grips) grips = o.userData.grips; });
      J.hands = () => {
        if (benchJob !== J || !J.tool.parent) return null;
        if (J.pose) J.pose();
        J.tool.updateWorldMatrix(true, false);
        J.tool.localToWorld(l.fromArray(grips[0]));
        if (grips[1]) J.tool.localToWorld(r.fromArray(grips[1]));
        else if (J.reel) J.reel.node.localToWorld(r.set(0, 0.02, 0));
        else r.set(J.O.x + Math.cos(J.f) * 0.30, J.O.y + 0.01, J.O.z + J.w * 0.3);   // (the other hand holds the board)
        if (J.lever === 'grinder') metalGrinderHands(J, l, r);
        else if (J.lever) { J.lever.updateWorldMatrix(true, false); J.lever.localToWorld(r.set(0, 0, 0)); if (J.near) J.tool.localToWorld(l.fromArray(J.near)); }
        // (from the piece to the feed handle and back in a moment, never in one frame)
        if (J.sw) { const k = (performance.now() - J.sw.t) / 450, e = k * k * (3 - 2 * k); if (k >= 1) J.sw = null; else { l.lerpVectors(J.sw.l, l.clone(), e); r.lerpVectors(J.sw.r, r.clone(), e); } }
        return { l, r };
      };
      J.change = fn => { J.hands(); const was = { l: l.clone(), r: r.clone(), t: performance.now() }; fn(); J.sw = was; };
      setKeloReach(J.hands, 30 * 60000, { held: true });
      J.lean = true;
      await benchHandsOn(J);
      if (T.at) return benchMachineWork(J, T);
      // up off the board and to where the work starts
      const p0 = J.tool.getWorldPosition(new THREE.Vector3()), q0 = J.tool.getWorldQuaternion(new THREE.Quaternion());
      J.t0 = performance.now(); J.held = true;
      await benchToolGo(J, p0, q0, () => benchToolStroke(J, 0), 1100);
      J.t0 = performance.now();
      J.pose = () => benchToolStroke(J, (performance.now() - J.t0) / 1000);
      J.stop = woodEachFrame(() => { if (J.pose) J.pose(); });
      return true;
    }
// Where the tool is, t seconds into the work: each cut across the board, or each hole, then lifted over to the next
function benchToolStroke(J, t) {
      const c = Math.cos(J.f), s = Math.sin(J.f), O = J.O, kind = J.kind, ease = e => e * e * (3 - 2 * e);
      const at = (x, y, z) => _wtP.set(O.x + (x * c + z * s) * WOOD_U, O.y + y * WOOD_U, O.z + (-x * s + z * c) * WOOD_U);
      if (kind === 'drill') {
        const p = (t / 4) % 1, n = Math.floor(t / 4) % 3, m = (n + 1) % 3, X = q => -0.10 + 0.10 * q;
        const down = p < 0.55 ? Math.sin(Math.PI * p / 0.55) : 0, go = p < 0.6 ? 0 : ease((p - 0.6) / 0.4);
        const y = BENCH_TOOLS.drill.tip + 0.012 - 0.03 * down + 0.02 * Math.sin(Math.PI * go);
        // (upright, the bit down over the board's middle line, its grip toward him)
        woodToolAt(J.tool, at(X(n) + (X(m) - X(n)) * go, y, -BENCH_TOOLS.drill.axis), J.f - Math.PI / 2, -Math.PI / 2);
        return;
      }
      if (kind === 'iron') {   // (joint by joint along the little board: heat it, feed the solder, off, on to the next)
        const p = (t / 3.4) % 1, n = Math.floor(t / 3.4) % 5, X = q => -0.032 + 0.016 * q, go = p < 0.78 ? 0 : ease((p - 0.78) / 0.22), x = X(n) + (X((n + 1) % 5) - X(n)) * go, up = 0.02 * Math.sin(Math.PI * go), P = benchTip.set(x, 0.004 + up, 0.012);
        const a = 0.75, L = BENCH_TOOLS.iron.tip;   // (the iron slants in from his right, down to its tip)
        woodToolAt(J.tool, at(P.x + L * Math.cos(a) * 0.8, P.y + L * Math.sin(a), P.z + L * Math.cos(a) * 0.6).clone(), J.f + Math.PI - Math.atan2(0.6, 0.8), -a);
        if (J.reel) woodToolAt(J.reel.node, at(P.x - 0.075, P.y + 0.05, P.z + 0.02 + (p > 0.2 && p < 0.7 ? 0 : 0.02)).clone(), J.f, -0.55);
        return;
      }
      if (kind === 'router') {
        woodToolAt(J.tool, at(0.13 * Math.sin(t * 0.9), 0, 0), J.f);
        return;
      }
      const T = kind === 'jig' ? 7 : 5, p = (t / T) % 1, push = p < 0.7, e = push ? p / 0.7 : 1 - ease((p - 0.7) / 0.3);
      woodToolAt(J.tool, at(0, -(BENCH_TOOLS[kind].foot || 0) + (push ? 0 : 0.07 * Math.sin(Math.PI * (p - 0.7) / 0.3)), -0.13 + 0.17 * e), J.f - Math.PI / 2);
    }
// The tool eased from where it is (world p0, q0) onto the pose set() gives it, his hands going with it
async function benchToolGo(J, p0, q0, set, ms) {
      const t0 = performance.now(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(WOOD_U, WOOD_U, WOOD_U);
      set();
      J.tool.updateWorldMatrix(true, false);
      J.tool.getWorldPosition(p1); J.tool.getWorldQuaternion(q1);
      const more = J.reel ? benchReelGo(J, set) : null;
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k), p = p0.clone().lerp(p1, e), P = J.tool.parent;
        if (!P) return;
        p.y += 0.12 * Math.sin(Math.PI * e);
        P.updateWorldMatrix(true, false);
        m.compose(p, q0.clone().slerp(q1, e), one).premultiply(P.matrixWorld.clone().invert()).decompose(J.tool.position, J.tool.quaternion, J.tool.scale);
        if (more) more(e);
      };
      J.pose = step;
      step();
      while (performance.now() - t0 < ms) { step(); await keloNextFrame(); }
      step();
    }
async function benchHandsOn(J, ms = 2600) {
      const v = new THREE.Vector3(), off = (h, p) => (h && p ? h.localToWorld(v.set(0, -KELO_PALM, 0)).distanceTo(p) : 0), t0 = performance.now();
      while (performance.now() - t0 < ms) {
        const p = J.hands(), a = p && off(keloLeftHand, p.l), b = p && off(keloRightHand, p.r), x = p && off(keloLeftHand, p.r), y = p && off(keloRightHand, p.l);
        if (!p || Math.min(Math.max(a, b), Math.max(x, y)) < 0.05) return;
        await keloNextFrame();
      }
    }
// The tool laid back on the board, his hands off it
async function benchToolRest() {
      const J = benchJob;
      if (!J || !J.held) return;
      if (J.stop) J.stop();
      if (BENCH_TOOLS[J.kind].at) await benchMachineBack(J);
      const p0 = J.tool.getWorldPosition(new THREE.Vector3()), q0 = J.tool.getWorldQuaternion(new THREE.Quaternion()), rest = J.rest;
      await benchToolGo(J, p0, q0, () => { J.tool.position.copy(rest.p); J.tool.quaternion.copy(rest.q); J.tool.scale.setScalar(1); if (J.reel) benchReelRest(J); }, 1100);
      J.pose = null; J.held = false; J.lean = false;
      J.tool.position.copy(rest.p); J.tool.quaternion.copy(rest.q); J.tool.scale.setScalar(1);
      clearKeloReach(J.hands);
    }
// Board and tools up off the bench and into his hands, when he is at it and goes back to the build
async function benchKitTake() {
      const J = benchJob;
      if (!J || Math.hypot(state.botPos.x - WORK_BENCH.x, state.botPos.z - WORK_BENCH.z) > 1) return;
      await benchToolRest();
      if (typeof metalGlassesGo === 'function') await metalGlassesGo(false);
      benchJob = null;
      setCarriedObject(J.root, 0, { lies: true });   // (the same board and tools, from where they lie)
      await keloHandoffSettled();
    }
function benchKitGone() {
      const J = benchJob;
      if (!J) return;
      if (J.stop) J.stop();
      if (J.hands) clearKeloReach(J.hands);
      benchJob = null;
      if (J.root.parent) J.root.parent.remove(J.root);
      J.root.traverse(o => { if (o.geometry && !o.userData.sharedGeometry) o.geometry.dispose(); });
    }
// His body while he is at it (js/workbench.js poseKeloAtWorkBench): leaning in as far as his arms need
function benchToolPose() {
      const J = typeof metalReachNow !== 'undefined' && metalReachNow ? metalReachNow : benchJob;
      if (!J || !(J.lean || J.leanNow > 0.01) || !keloBody || state.isWalking) return false;
      const k = keloGroup.position, p = J.hands();
      if (!p) return false;
      KELO_JOINTS.forEach(([, get]) => get().rotation.set(0, 0, 0));
      keloAnim.mode = 'other';
      state.botRotY = J === benchJob ? J.f : WORK_BENCH.face;
      keloGroup.rotation.set(0, state.botRotY, 0);
      const y = (p.l.y + p.r.y) / 2, out = Math.max(Math.hypot(p.l.x - k.x, p.l.z - k.z), Math.hypot(p.r.x - k.x, p.r.z - k.z));
      const want = J.lean ? routerLeanFor(y - k.y, out) : 0, was = Number.isFinite(J.leanNow) ? J.leanNow : 0;
      J.leanNow = was + (want - was) * 0.12;
      keloBody.rotation.x = J.leanNow;
      if (typeof keloHead !== 'undefined' && keloHead) keloHead.rotation.x = 0.2 - J.leanNow * 0.4;
      return true;
    }

// --- Soldering ------------------------------------------------------------------------------------------------
const benchTip = new THREE.Vector3();
const benchMat = (color, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
function benchPart(g, geo, mat, x, y, z, rx = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; }
// The iron, its tip toward +x: 60 W, 20 cm
function benchIronMake() {
      const g = new THREE.Group(), Q = Math.PI / 2, y = 0.012, steel = benchMat(0xc7ccd1, 0.3, 0.9);
      benchPart(g, new THREE.CylinderGeometry(0.011, 0.0095, 0.1, 14), benchMat(0x1d4ed8, 0.5), 0.05, y, 0, 0, Q);
      benchPart(g, new THREE.CylinderGeometry(0.012, 0.012, 0.012, 14), benchMat(0x111827, 0.7), 0.104, y, 0, 0, Q);
      benchPart(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.06, 10), steel, 0.14, y, 0, 0, Q);
      benchPart(g, new THREE.CylinderGeometry(0.0006, 0.0035, 0.03, 10), benchMat(0x9a7b5b, 0.35, 0.8), 0.185, y, 0, 0, -Q);
      return g;
    }
// With it on the board: its holder, the reel of solder and the little circuit board he works on
function benchSolderThings(inner, tools, S) {
      const top = BENCH_BOARD.block + BENCH_BOARD.t, y0 = S[1] ? top : 0, g = new THREE.Group();
      benchPart(g, new THREE.BoxGeometry(0.05, 0.012, 0.07), benchMat(0x111827, 0.7), S[0] + 0.03, y0 + 0.006, S[2]);
      [0.018, -0.018].forEach(z => benchPart(g, new THREE.BoxGeometry(0.01, 0.026, 0.006), benchMat(0x9aa1a6, 0.4, 0.8), S[0] + 0.03, y0 + 0.022, S[2] + z));
      benchPart(g, new THREE.BoxGeometry(0.1, 0.0016, 0.07), benchMat(0x14663a, 0.45), 0, top + 0.0008, 0);
      const pad = new THREE.CylinderGeometry(0.0026, 0.0026, 0.002, 8), tin = benchMat(0xd7dbe0, 0.25, 0.9);
      for (let i = 0; i < 5; i++) benchPart(g, pad, tin, -0.032 + 0.016 * i, top + 0.0026, 0.012);
      benchPart(g, new THREE.BoxGeometry(0.016, 0.004, 0.016), benchMat(0x18181b, 0.5), 0, top + 0.0036, -0.014);
      inner.add(g);
      tools.iron.node.position.y = y0 + 0.012; tools.iron.p.copy(tools.iron.node.position);
      // (the reel stands on its rim's flat side, a few centimetres of wire out in front: toward +x)
      const node = new THREE.Group(), Q = Math.PI / 2;
      benchPart(node, new THREE.CylinderGeometry(0.02, 0.02, 0.022, 16), tin, 0, 0.022, 0, Q); [-0.013, 0.013].forEach(z => benchPart(node, new THREE.CylinderGeometry(0.022, 0.022, 0.003, 18), benchMat(0xb91c1c, 0.6), 0, 0.022, z, Q));
      benchPart(node, new THREE.CylinderGeometry(0.0006, 0.0006, 0.07, 6), tin, 0.052, 0.012, 0, 0, Q);
      node.position.set(-0.16, top, 0.05); inner.add(node);
      tools.iron.reel = { node, p: node.position.clone(), q: node.quaternion.clone() };
    }
// The reel goes with the iron: from where it is now to where set() puts it
function benchReelGo(J, set) {
      const N = J.reel.node, p0 = N.getWorldPosition(new THREE.Vector3()), q0 = N.getWorldQuaternion(new THREE.Quaternion());
      set(); N.updateWorldMatrix(true, false);
      const p1 = N.getWorldPosition(new THREE.Vector3()), q1 = N.getWorldQuaternion(new THREE.Quaternion()), m = new THREE.Matrix4(), one = new THREE.Vector3(WOOD_U, WOOD_U, WOOD_U);
      return e => { const p = p0.clone().lerp(p1, e), P = N.parent; if (!P) return; p.y += 0.06 * Math.sin(Math.PI * e); m.compose(p, q0.clone().slerp(q1, e), one).premultiply(P.matrixWorld.clone().invert()).decompose(N.position, N.quaternion, N.scale); };
    }
function benchReelRest(J) { const R = J.reel; R.node.position.copy(R.p); R.node.quaternion.copy(R.q); R.node.scale.setScalar(1); }

// --- The drill press and the band saw, on a steel bench of their own to the right of the sawhorses ---------------------------------
// (benchtop machines at real size, metres; x from the bench's middle in units; their front toward him)
// (the notcher, the chop saw and the vise with the grinder on the same bench: js/metalbench.js)
const BENCH_MACH = { x: 2.84, top: 0.95, w: 3.18, d: 0.85, press: { x: 0.21, table: 0.2, z: 0.04, stand: 0.29 }, saw: { x: 1.07, table: 0.32, z: 0.02, stand: 1.07 },
  notch: { stand: -0.24 }, chop: { stand: -1.16 }, vise: { stand: -0.28 } };
const BENCH_FEED = 0.35;   // the feed handle's rest, in his reach
let benchMach = null;
function benchMachinesBuild(parent) {
      const B = BENCH_MACH, g = new THREE.Group(), Q = Math.PI / 2, iron = benchMat(0x4b5563, 0.45, 0.6), steel = benchMat(0xb6bcc2, 0.3, 0.85), dark = benchMat(0x1f2937, 0.6), green = benchMat(0x2f6b4f, 0.5, 0.2), blue = benchMat(0x1e4e8c, 0.5, 0.2);
      g.position.set(B.x, 0, 0); parent.add(g);
      const box = (p, w, h, d, m, x, y, z) => benchPart(p, new THREE.BoxGeometry(w, h, d), m, x, y, z), cyl = (p, r, h, m, x, y, z, rx = 0, rz = 0) => benchPart(p, new THREE.CylinderGeometry(r, r, h, 16), m, x, y, z, rx, rz);
      // (a plain bench until the modelled one has loaded)
      const plain = new THREE.Group(); g.add(plain);
      box(plain, B.w, 0.06, B.d, iron, 0, B.top - 0.03, 0); box(plain, B.w - 0.1, 0.04, B.d - 0.1, iron, 0, 0.25, 0);
      [-1, 1].forEach(a => [-1, 1].forEach(b => box(plain, 0.08, B.top - 0.06, 0.08, dark, a * (B.w / 2 - 0.06), (B.top - 0.06) / 2, b * (B.d / 2 - 0.06))));
      const mach = x => { const m = new THREE.Group(); m.position.set(x, B.top, 0); m.scale.setScalar(WOOD_U); g.add(m); return m; };
      // the press: 0.68 m high, a 13 mm chuck; its feed handle on the right
      const p = mach(B.press.x), z = B.press.z;
      box(p, 0.2, 0.035, 0.3, green, 0, 0.0175, 0); cyl(p, 0.024, 0.62, steel, 0, 0.33, -0.1); box(p, 0.19, 0.018, 0.19, iron, 0, B.press.table - 0.009, z); box(p, 0.06, 0.04, 0.1, iron, 0, B.press.table - 0.035, -0.07);
      box(p, 0.15, 0.13, 0.3, green, 0, 0.555, -0.01); box(p, 0.15, 0.05, 0.3, dark, 0, 0.645, -0.01);
      const quill = new THREE.Group(); quill.position.set(0, 0.49, z); p.add(quill); cyl(quill, 0.022, 0.09, steel, 0, -0.03, 0);
      const bit = new THREE.Group(); quill.add(bit); cyl(bit, 0.02, 0.05, dark, 0, -0.095, 0); cyl(bit, 0.004, 0.085, steel, 0, -0.16, 0); box(bit, 0.044, 0.008, 0.008, steel, 0, -0.095, 0);
      const feed = new THREE.Group(); feed.position.set(0.1, 0.52, z); feed.rotation.x = BENCH_FEED; p.add(feed); cyl(feed, 0.018, 0.05, steel, 0, 0, 0, 0, Q);
      const knob = new THREE.Group();
      [0, 1, 2].forEach(i => { const a = i * Math.PI * 2 / 3, s = new THREE.Group(); s.rotation.x = a; feed.add(s); cyl(s, 0.005, 0.13, steel, 0.02, 0.065, 0); benchPart(s, new THREE.SphereGeometry(0.015, 12, 10), dark, 0.02, 0.135, 0); if (!i) { knob.position.set(0.02, 0.135, 0); s.add(knob); } });
      // the band saw: 0.8 m high, its blade running down through the table
      const w = mach(B.saw.x), T = B.saw.table;
      box(w, 0.34, 0.27, 0.26, blue, 0, 0.135, -0.03); box(w, 0.09, 0.5, 0.12, blue, -0.14, 0.42, -0.085); box(w, 0.34, 0.24, 0.17, blue, 0, 0.68, -0.05);
      box(w, 0.3, 0.02, 0.3, iron, 0.03, T - 0.01, 0.01); box(w, 0.02, 0.14, 0.02, steel, 0.05, 0.53, B.saw.z - 0.02); box(w, 0.004, 0.27, 0.01, steel, 0.05, T + 0.13, B.saw.z);
      const wheel = cyl(w, 0.05, 0.012, steel, 0.03, 0.68, 0.04, Q); box(wheel, 0.02, 0.014, 0.08, dark, 0, 0, 0);
      benchMach = { g, press: { m: p, quill, bit, feed, knob }, saw: { m: w, wheel } };
      if (typeof metalBenchBuild === 'function') Object.assign(benchMach, metalBenchBuild(g, plain));
      return benchMach;
    }
// What he drills and what he saws is the part's own piece (by the plan and the part, never by the words of a step); for a plan
// that is not in the table: a bar of pine, a board of it
const BENCH_PIECES = { 'ultralight/wings': 'spar', 'ultralight/instruments': 'panel', 'guitar/body': 'body', 'guitar/hardware': 'body', 'guitar/neck': 'neck' };
let benchPartKey = '';   // 'plan/part' he is at (js/assembly.js buildNextSubAssembly)
function benchPieceFor(plain) { return BENCH_PIECES[benchPartKey] || plain; }
const benchHoleAt = i => -0.08 + 0.08 * i;
function benchPieceMake(kind) {
      if (kind === 'spar' || kind === 'panel') {
        const g = new THREE.Group(), alu = benchMat(0xc9ced3, 0.35, 0.8); if (typeof finishMaterial === 'function') finishMaterial(alu, 'metal');
        if (kind === 'spar') benchPart(g, new THREE.CylinderGeometry(0.019, 0.019, 0.42, 24), alu, 0, 0.019, 0, 0, Math.PI / 2); else benchPart(g, new THREE.BoxGeometry(0.34, 0.003, 0.16), alu, 0, 0.0015, 0);
        g.userData.holes = [0, 1, 2].map(i => { const h = benchPart(g, new THREE.CylinderGeometry(kind === 'panel' ? 0.028 : 0.004, kind === 'panel' ? 0.028 : 0.004, 0.0006, 20), benchMat(0x101214, 0.9), benchHoleAt(i), kind === 'panel' ? 0.0032 : 0.0381, 0); h.castShadow = false; h.visible = false; return h; });
        return g;
      }
      if (kind === 'body' || kind === 'neck') {
        const g = new THREE.Group(), ash = benchMat(kind === 'body' ? 0xd8b98a : 0xe9cf9c, 0.75), T = kind === 'body' ? 0.045 : 0.025; if (typeof finishMaterial === 'function') finishMaterial(ash, 'wood');
        benchPart(g, new THREE.BoxGeometry(kind === 'body' ? 0.18 : 0.13, T, 0.3), ash, 0, T / 2, 0);
        if (benchPartKey !== 'guitar/hardware') g.userData.grips = [[-0.05, T + 0.022, 0.1], [0.05, T + 0.022, 0.1]];
        return g;
      }
      const g = new THREE.Group(), look = benchMat(0xc79a5b, 0.8); if (typeof finishMaterial === 'function') finishMaterial(look, 'wood');
      if (kind === 'bar') benchPart(g, new THREE.BoxGeometry(0.34, 0.04, 0.05), look, 0, 0.02, 0); else benchPart(g, new THREE.BoxGeometry(0.15, 0.022, 0.24), look, 0, 0.011, 0);
      return g;
    }
function benchHolesOf(J) { let h = null; if (J.tool.traverse) J.tool.traverse(o => { if (!h && o.userData.holes) h = o.userData.holes; }); return h; }
async function benchWait(ms) { const t0 = performance.now(); while (performance.now() - t0 < ms) await keloNextFrame(); }
// In front of him as he walks, level, both hands on it
function benchPieceCarry(J) { const p = woodOwnPoint(0, 0.68, 0.27, new THREE.Vector3()); woodToolAt(J.tool, p, keloGroup.rotation.y); }
async function benchTurn(face) {
      const r0 = keloGroup.rotation.y, da = Math.atan2(Math.sin(face - r0), Math.cos(face - r0)), t0 = performance.now(), ms = 200 + Math.abs(da) * 350;
      for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / ms); state.botRotY = r0 + da * k * k * (3 - 2 * k); await keloNextFrame(); }
    }
async function benchStepTo(x, z) {
      await benchTurn(Math.atan2(x - state.botPos.x, z - state.botPos.z));
      state.targetPos = { x, z };
      const there = await waitForArrival(8000);
      // (round to the machine over a moment, the piece going with him, the last bit of the way too: his walk ends up to a
      // third of a unit short, and from there his far hand was 20.8 cm off the piece as he laid it back, BUG-185)
      const p0 = { ...state.botPos }, d = Math.hypot(x - p0.x, z - p0.z);
      const turned = benchTurn(WORK_BENCH.face);
      if (d > 0.02 && d < 0.35) {
        const t0 = performance.now(), ms = 250 + d * 1200;
        for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / ms); const e = k * k * (3 - 2 * k); state.botPos = { x: p0.x + (x - p0.x) * e, z: p0.z + (z - p0.z) * e }; state.targetPos = { ...state.botPos }; await keloNextFrame(); }
      }
      await turned;
      await benchWait(250);
      return there !== false || Math.hypot(state.botPos.x - x, state.botPos.z - z) < 0.3;
    }
// Piece in both hands over to the machine, onto its table, and at work there until benchToolRest
async function benchMachineWork(J, T) {
      if (!benchMach) return false;
      const M = J.mach = benchMach[T.at], D = BENCH_MACH[T.at], c = workBenchTopCenter(), v = new THREE.Vector3(), at = () => { J.tool.getWorldPosition(v); return [v.clone(), J.tool.getWorldQuaternion(new THREE.Quaternion())]; };
      J.held = true; J.back = { x: state.botPos.x, z: state.botPos.z };
      await benchToolGo(J, ...at(), () => benchPieceCarry(J), 800);
      J.pose = () => benchPieceCarry(J); J.lean = false;
      if (!(await benchStepTo(c.x + BENCH_MACH.x + D.stand, c.z + BENCH_MACH.d / 2 + 0.34))) { J.lean = true; await benchMachineBack(J); return false; }
      J.lean = true; J.atMach = true;
      await benchToolGo(J, ...at(), () => benchMachStroke(J, 0), 900);
      if (T.start) await T.start(J);
      if (T.at === 'press') { J.change(() => { J.near = [-0.12, 0.03, 0.02]; J.lever = M.knob; }); await benchWait(500); await benchHandsOn(J, 1200); }
      J.t0 = performance.now();
      J.pose = () => benchMachStroke(J, (performance.now() - J.t0) / 1000);
      J.stop = woodEachFrame(() => { if (J.pose) J.pose(); });
      return true;
    }
// t seconds into the work: hole after hole along the bar, or cut after cut through the board
function benchMachStroke(J, t) {
      const M = J.mach, ease = e => e * e * (3 - 2 * e), T0 = BENCH_TOOLS[J.kind];
      if (T0.stroke) return T0.stroke(J, t);
      if (J.kind === 'press') {
        const D = BENCH_MACH.press, p = (t / 4.2) % 1, n = Math.floor(t / 4.2) % 3, X = q => -0.08 + 0.08 * q, down = p < 0.62 ? Math.sin(Math.PI * p / 0.62) : 0, go = p < 0.66 ? 0 : ease((p - 0.66) / 0.34);
        woodToolAt(J.tool, M.m.localToWorld(benchTip.set(-(X(n) + (X((n + 1) % 3) - X(n)) * go), D.table, D.z)).clone(), 0);
        const H = J.holes === undefined ? (J.holes = benchHolesOf(J)) : J.holes;
        if (H && down > 0.9) H[n].visible = true;
        M.quill.position.y = 0.49 - 0.075 * down; M.bit.rotation.y = t * 40; M.feed.rotation.x = BENCH_FEED + 1.15 * down;
        return;
      }
      const D = BENCH_MACH.saw, T = 5.5, p = (t / T) % 1, n = Math.floor(t / T) % 3, e = p < 0.7 ? p / 0.7 : 1 - ease((p - 0.7) / 0.3), X = [0.0, 0.03, 0.055], x = X[n] + (X[(n + 1) % 3] - X[n]) * (p < 0.88 ? 0 : ease((p - 0.88) / 0.12));
      // (from clear in front of the blade till it is two thirds through)
      woodToolAt(J.tool, M.m.localToWorld(benchTip.set(0.05 - 0.04 + x, D.table, D.z + 0.135 - 0.15 * e)).clone(), 0);
      M.wheel.rotation.y = t * 14;
    }
async function benchMachineBack(J) {
      const v = new THREE.Vector3(), at = () => { J.tool.getWorldPosition(v); return [v.clone(), J.tool.getWorldQuaternion(new THREE.Quaternion())]; };
      if (J.stop) J.stop();
      if (J.live && BENCH_TOOLS[J.kind].release) { J.rest.used = true; await BENCH_TOOLS[J.kind].release(J); }
      if (J.mach && J.mach.feed) { const q = J.mach.quill.position.y, f = J.mach.feed.rotation.x, t0 = performance.now(), hold = at(); J.pose = null; for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / 350); J.mach.quill.position.y = q + (0.49 - q) * k; J.mach.feed.rotation.x = f + (BENCH_FEED - f) * k; await keloNextFrame(); } }
      if (J.lever) { J.change(() => { J.lever = J.near = null; }); await benchWait(500); }
      if (J.atMach) await benchHandsOn(J, 1200);
      await benchToolGo(J, ...at(), () => benchPieceCarry(J), 800);
      J.pose = () => benchPieceCarry(J); J.lean = false; J.atMach = false;
      if (J.back) await benchStepTo(J.back.x, J.back.z);
      J.lean = true;
    }
