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
  router: { re: /^(?!.*(table|cnc|bits?)).*\brouter\b/i, item: 'Router', grips: [[-0.085, 0.09, 0], [0.085, 0.09, 0]] },
  drill: { re: /^(?!.*(press|bits?)).*\bdrill\b/i, item: 'Cordless drill', drawn: true, tip: 0.23, axis: 0.215, grips: [[-0.025, 0.12, 0]] }
};
let benchJob = null;   // { kit, tool, kind, O, f, t0, hands, off, working } while the board is on the bench
// Which of these tools a step at the bench is worked with (null: a big machine, a soldering iron, welding...)
function benchToolKind(step, tool, spot) {
      if (!step || !tool || !spot || !spot.bench || typeof WORK_BENCH === 'undefined' || spot.locKey !== WORK_BENCH.locKey) return null;
      if (step.verb !== 'cut' && step.verb !== 'drill') return null;
      return Object.keys(BENCH_TOOLS).find(k => BENCH_TOOLS[k].re.test(String(tool.name || ''))) || null;
    }
// Where the tools lie: on the board's two ends, a third on the bench behind it
const BENCH_SLOTS = [[-0.33, 1, 0], [0.30, 1, 0], [-0.36, 0, -0.24]];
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
        const T = BENCH_TOOLS[kind], S = BENCH_SLOTS[i], node = new THREE.Group(), model = T.drawn ? cordlessDrillModel() : buildItemModel3D(T.item, { label: false });
        model.scale.setScalar(1);
        node.add(model);
        node.position.set(S[0], S[1] ? B.block + B.t : 0, S[2]);
        inner.add(node);
        tools[kind] = { node, p: node.position.clone(), q: node.quaternion.clone() };
      });
      inner.scale.setScalar(WOOD_U);
      out.add(inner);
      out.name = 'benchKit';
      out.userData = { ownSize: true, benchKit: true, board, tools };
      return out;
    }
function benchKitIn(o) { let k = null; if (o) o.traverse(c => { if (!k && c.userData && c.userData.benchKit) k = c; }); return k; }
// Into his hands as he sets off for the bench
// (kinds: every tool the bench steps of this part want; the board he left there last time does if they lie on it)
function benchKitCarry(kinds) {
      if (typeof setCarriedObject !== 'function') return;
      if (benchJob && kinds.every(k => benchJob.kit.userData.tools[k])) { setCarriedObject(null); return; }
      if (benchJob) benchKitGone();
      const has = benchKitIn(typeof carriedObject !== 'undefined' ? carriedObject : null);
      if (has && kinds.every(k => has.userData.tools[k])) return;
      setCarriedObject(benchKitMake(kinds));
    }
function benchKitSpot() { const c = workBenchTopCenter(); return { x: c.x, y: c.y, z: c.z + BENCH_BOARD.z }; }
// At the bench: the board set down, the tool in his hands and at work (until benchToolRest)
async function benchToolWork(kind, kinds = [kind]) {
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
      const J = benchJob, u = J.kit.userData, T = BENCH_TOOLS[kind], b = new THREE.Box3();
      J.kind = kind; J.tool = u.tools[kind].node; J.rest = u.tools[kind]; J.f = WORK_BENCH.face;
      b.setFromObject(u.board);
      J.O = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
      J.w = b.max.z - b.min.z;
      const l = new THREE.Vector3(), r = new THREE.Vector3();
      J.hands = () => {
        if (benchJob !== J || !J.tool.parent) return null;
        if (J.pose) J.pose();
        J.tool.updateWorldMatrix(true, false);
        J.tool.localToWorld(l.fromArray(T.grips[0]));
        if (T.grips[1]) J.tool.localToWorld(r.fromArray(T.grips[1]));
        else r.set(J.O.x + Math.cos(J.f) * 0.30, J.O.y + 0.01, J.O.z + J.w * 0.3);   // (the other hand holds the board)
        return { l, r };
      };
      setKeloReach(J.hands, 30 * 60000, { held: true });
      J.lean = true;
      await benchHandsOn(J);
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
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k), p = p0.clone().lerp(p1, e), P = J.tool.parent;
        if (!P) return;
        p.y += 0.12 * Math.sin(Math.PI * e);
        P.updateWorldMatrix(true, false);
        m.compose(p, q0.clone().slerp(q1, e), one).premultiply(P.matrixWorld.clone().invert()).decompose(J.tool.position, J.tool.quaternion, J.tool.scale);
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
      const p0 = J.tool.getWorldPosition(new THREE.Vector3()), q0 = J.tool.getWorldQuaternion(new THREE.Quaternion()), rest = J.rest;
      await benchToolGo(J, p0, q0, () => { J.tool.position.copy(rest.p); J.tool.quaternion.copy(rest.q); J.tool.scale.setScalar(1); }, 1100);
      J.pose = null; J.held = false; J.lean = false;
      J.tool.position.copy(rest.p); J.tool.quaternion.copy(rest.q); J.tool.scale.setScalar(1);
      clearKeloReach(J.hands);
    }
// Board and tools up off the bench and into his hands, when he is at it and goes back to the build
async function benchKitTake() {
      const J = benchJob;
      if (!J || Math.hypot(state.botPos.x - WORK_BENCH.x, state.botPos.z - WORK_BENCH.z) > 1) return;
      await benchToolRest();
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
      const J = benchJob;
      if (!J || !(J.lean || J.leanNow > 0.01) || !keloBody || state.isWalking) return false;
      const k = keloGroup.position, p = J.hands();
      if (!p) return false;
      KELO_JOINTS.forEach(([, get]) => get().rotation.set(0, 0, 0));
      keloAnim.mode = 'other';
      state.botRotY = J.f;
      keloGroup.rotation.set(0, J.f, 0);
      const y = (p.l.y + p.r.y) / 2, out = Math.max(Math.hypot(p.l.x - k.x, p.l.z - k.z), Math.hypot(p.r.x - k.x, p.r.z - k.z));
      const want = J.lean ? routerLeanFor(y - k.y, out) : 0, was = Number.isFinite(J.leanNow) ? J.leanNow : 0;
      J.leanNow = was + (want - was) * 0.12;
      keloBody.rotation.x = J.leanNow;
      if (typeof keloHead !== 'undefined' && keloHead) keloHead.rotation.x = 0.2 - J.leanNow * 0.4;
      return true;
    }
