// The woodshop's hand tools (north building, floor 3), held and worked as a woodworker holds them, both hands:
//   plane  his back hand round the tote, his front hand on the knob, long strokes along the board, his weight going with it
//   saw    one hand through the handle, the elbow beside him, the other holding the board; the cut goes across the board
//   chisel one hand behind the handle, the other on the blade guiding it, bevel down, toward the line
//   block  one hand on the sanding block, along the grain, the other holding the board
//   rule   both hands, laid along the board
//   clamp  two bar clamps over the glued-up piece, one hand on the bar, the other on the handle as the jaw closes
// The tools (wood-hand-tools.glb, tools/blender/workshop/wood_hand_tools.py, real size) lie on the bench, the clamps stand
// against the low assembly table. He walks to one, takes it, works, and lays it back: nothing appears in his hands.
// Sides: his own +x is keloRightArm's side (his left, as he faces +z); a point at his own -x goes to l.
const WOOD_TOOL_FILE = 'wood-hand-tools.glb';
// Where each lies on the bench (metres, the bench's own frame), axes: where the tool's own x and y point
// (the rule lies this side of the board: behind it, he leaned over for it with his trunk 7 cm in the bench's edge)
const WOOD_TOOL_HOME = {
  plane: { at: [-0.37, 0.90, 0.17], x: [-1, 0, 0], y: [0, 1, 0] },
  rule: { at: [0.14, 0.90, 0.185], x: [-1, 0, 0], y: [0, 1, 0] },
  saw: { at: [0.62, 0.913, -0.050], x: [0, 0, -1], y: [-1, 0, 0] },
  chisel: { at: [0.70, 0.913, -0.02], x: [0, 0, -1], y: [0, 1, 0] },
  block: { at: [0.785, 0.90, 0.16], x: [0, 0, -1], y: [0, 1, 0] }
};
// The two clamps against the assembly table's end: standing on the floor, leaning on the top's edge
const WOOD_CLAMP_HOME = [-0.09, 0.09].map(z => ({ at: [-0.648, 0.379, z], x: [0.075, 0.9972, 0], y: [-0.9972, 0.075, 0] }));
const WOOD_TOOL_FOR = { measure: 'rule', saw: 'saw', pare: 'chisel', sand: 'block', plane: 'plane' };
const WOOD_TOOL_STAND = { saw: 0.56, block: 0.50, chisel: 0.50, plane: 0.50, rule: 0.50 };   // (how far in front of the board he stands, metres: bent over it from 0.45 his chest was 4 cm in the bench's edge, all the while he pared and planed, BUG-806)
const _wtA = new THREE.Vector3(), _wtB = new THREE.Vector3(), _wtC = new THREE.Vector3(), _wtM = new THREE.Matrix4(), _wtN = new THREE.Matrix4(), _wtQ = new THREE.Quaternion(), _wtS = new THREE.Vector3();

// One tool of its own, joined per material, or null while the model is not there
function woodToolMake(kind) {
      const rec = woodGlb(WOOD_TOOL_FILE);
      const src = rec.scene && rec.scene.getObjectByName(kind);
      if (!src) return null;
      const t = woodGlbClone(src), g = n => t.getObjectByName(`${kind}_${n}`) || null;
      t.position.set(0, 0, 0); t.quaternion.identity(); t.scale.setScalar(1);
      const grips = { r: g('r'), l: g('l') }, jaw = g('jaw');
      if (typeof mmJoin === 'function') { if (jaw) { jaw.userData.wholeParts = true; mmJoin(jaw, [grips.r].filter(Boolean)); } mmJoin(t, [jaw, grips.r, grips.l].filter(Boolean)); }
      t.name = 'hand_' + kind;
      t.userData = { handTool: kind, grips, jaw, realSize: true, ownSize: true, wholeParts: true };
      return t;
    }
// A tool's pose from the way its own x and y point (its parent's frame)
function woodToolLay(t, H) {
      _wtA.fromArray(H.x).normalize(); _wtB.fromArray(H.y).normalize(); _wtC.crossVectors(_wtA, _wtB);
      t.quaternion.setFromRotationMatrix(_wtM.makeBasis(_wtA, _wtB, _wtC));
      t.position.fromArray(H.at);
    }
// The tools on their places, as the bench or the assembly table is built (js/woodshop.js onBuilt)
function woodToolsOut(m, homes) {
      const put = () => {
        const u = m.userData;
        if (!u.glb || u.tools) return;
        const tools = {};
        Object.entries(homes).forEach(([k, H]) => { const t = woodToolMake(k.replace(/\d$/, '')); if (!t) return; u.glb.add(t); woodToolLay(t, H); t.userData.home = H; tools[k] = t; });
        if (Object.keys(tools).length) u.tools = tools;
      };
      put();
      if (!m.userData.tools) woodGlb(WOOD_TOOL_FILE).promise.then(s => { if (s && m.parent) put(); });
    }
// The tool in the world: its origin at p, turned by yaw (his own frame's: tool x along his +x), pitched about its z
function woodToolAt(t, p, yaw, pitch = 0, roll = 0) {
      const P = t.parent;
      if (!P) return;
      P.updateWorldMatrix(true, false);
      _wtN.copy(P.matrixWorld).invert();
      _wtQ.setFromEuler(_wtE.set(roll, yaw, pitch, 'YZX'));
      _wtM.compose(p, _wtQ, _wtS.setScalar(WOOD_U)).premultiply(_wtN).decompose(t.position, t.quaternion, t.scale);
    }
const _wtE = new THREE.Euler(), _wtP = new THREE.Vector3(), _wtO = new THREE.Vector3();
// A point of his own frame (metres: x his keloRightArm's side, y up from his feet, z ahead) in the world
function woodOwnPoint(x, y, z, out) {
      const f = keloGroup.rotation.y, c = Math.cos(f), s = Math.sin(f), k = keloGroup.position;
      return out.set(k.x + (x * c + z * s) * WOOD_U, k.y + y * WOOD_U, k.z + (-x * s + z * c) * WOOD_U);
    }
// Carried: level in front of him, both hands on it; the saw at his side, pointing ahead and down
function woodToolCarry(t) {
      const f = keloGroup.rotation.y, kind = t.userData.handTool;
      if (kind === 'saw') woodToolAt(t, woodOwnPoint(-0.22, 0.72, 0.42, _wtP), f - Math.PI / 2, -0.15);
      else if (kind === 'chisel') woodToolAt(t, woodOwnPoint(0.12, 0.86, 0.32, _wtP), f, -0.2);
      else if (kind === 'block') woodToolAt(t, woodOwnPoint(-0.18, 0.84, 0.28, _wtP), f);
      else if (kind === 'clamp') woodToolAt(t, woodOwnPoint(0.02, 0.80, 0.30, _wtP), f + Math.PI);
      else woodToolAt(t, woodOwnPoint(0, 0.84, 0.32, _wtP), f);
    }
// How far each hand shuts on a tool's grip, and the tool's own axis that runs through the fist there (null: the hand lies over it, as on a sanding block)
const WOOD_GRIPS = { saw: { r: [0.88, 'y', 1] }, plane: { r: [0.85, 'y'], l: [0.6, null] }, chisel: { r: [0.88, 'x'], l: [0.6, 'x'] }, block: { r: [0.42, null], flat: 1 }, rule: { r: [0.6, null], l: [0.6, null] }, clamp: { r: [0.88, 'x'], l: [0.75, 'x'] } };
const _wtUp = new THREE.Vector3(0, 1, 0), _wtGa = new THREE.Vector3(), _wtGb = new THREE.Vector3();
// (out: what a reach gives, js/kelo-ik.js keloGripsOf: l the hand on grip r, r the other one, on grip l or flat on the work)
function woodToolGrips(t, out) {
      const G = WOOD_GRIPS[t.userData.handTool]; if (!G) return out;
      const ax = (a, v) => (a ? v.set(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, 0).transformDirection(t.matrixWorld) : null);
      out.gl = G.r[0]; out.al = ax(G.r[1], _wtGa); _wtGa.way = G.r[2] || 0; const two = t.userData.grips.l && G.l; out.gr = two ? G.l[0] : 0.12; out.ar = two ? ax(G.l[1], _wtGb) : null; out.nr = two ? null : _wtUp; out.nl = G.flat ? _wtUp : null; return out;
    }
// His hands: on the tool's grips, and (while he works) the free one on the board at hold()
function woodToolHands(t, hold = null) {
      const g = t.userData.grips, l = new THREE.Vector3(), r = new THREE.Vector3();
      return () => {
        woodGougePoseNow(t);
        if (!t.parent || !g.r) return null;
        t.updateWorldMatrix(true, true);
        g.r.getWorldPosition(l);
        const h = t.userData.oneHand ? null : g.l ? g.l.getWorldPosition(r) : hold ? hold(r) : null;
        return woodToolGrips(t, { l, r: h });
      };
    }
// To a tool lying low: a clamp stands against the table's end, under the piece on it, and he bent over for it with his head in the piece: down on his knees to it,
// upright; to the others over the bench's edge
function woodToolBend(t) {
      if (t.userData.handTool !== 'clamp' || typeof keloSquat !== 'function' || typeof KELO_SHOULDER === 'undefined') { if (typeof routerLean === 'function') routerLean(t.userData.mid); return; }
      const LEAN = 0.1, arm = (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.9;
      indoorTrip.pose = () => {
        const p = t.userData.mid(), k = keloGroup.position; if (!p) return;
        const out = Math.max(0, Math.hypot(p.x - k.x, p.z - k.z) - 0.12), h = p.y - indoorTrip.pos.y, need = KELO_SHOULDER.y - h - Math.sqrt(Math.max(0, arm * arm - out * out));
        indoorTrip.crouchTarget = Math.max(0, Math.min(0.75 * (KELO_THIGH + KELO_SHIN), need)); keloSquat(indoorTrip.crouch); keloBody.rotation.x = LEAN * Math.min(1, indoorTrip.crouch / 0.2); keloHead.rotation.x = 0.25;
      };
    }
// Taken from where it lies: he stands before it, his hands go to its grips, it comes up with them
// (the bench's edge is 0.31 m from its middle, his trunk 0.2 deep: from 0.47 he stood 4 cm in it, upright too, with every tool he took or laid back, BUG-806)
const WOOD_TOOL_TAKE = 0.52;
async function woodToolTake(ctx, t, hands, standZ = WOOD_TOOL_TAKE) {
      const def = ctx.def, g = t.userData.grips, F = ctx.model.userData.glb;
      t.updateWorldMatrix(true, true);
      const a = F.worldToLocal(g.r.getWorldPosition(new THREE.Vector3())), b = g.l ? F.worldToLocal(g.l.getWorldPosition(new THREE.Vector3())) : a;
      const side = typeof standZ === 'object', x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
      const at = side ? woodAt(def, standZ.x, standZ.z) : woodAt(def, x, standZ), to = woodAt(def, side ? x : x, side ? z : 0);
      t.userData.from = { at, to };
      // (a clamp stands on the floor: by its handle, the other hand under the bar once it is level)
      t.userData.oneHand = t.userData.handTool === 'clamp';
      indoorTrip.pose = null;
      await ctx.walk(at.x, at.z); ctx.face(to.x, to.z); await woodTurnedRound(ctx);
      const mid = () => { const p = hands(); return p ? (p.r ? _wtO.copy(p.l).add(p.r).multiplyScalar(0.5) : _wtO.copy(p.l)) : null; };
      t.userData.mid = mid;
      setKeloReach(hands, 600000, { held: true });
      woodToolBend(t);
      await woodHandsOn(ctx, hands);
      keloHeldTool.obj = t;
      await woodGougeMove(ctx, t, 700, woodToolCarry);
      woodGougeFollow(t, () => woodToolCarry(t));
      if (t.userData.oneHand) { t.userData.oneHand = false; await ctx.wait(450); }
    }
// Walked with it in his hands to where he works (x, z: the machine's own metres), facing (fx, fz)
async function woodToolWalk(ctx, t, at, to) {
      indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
      woodGougeFollow(t, () => woodToolCarry(t));
      const stop = woodEachFrame(() => woodGougePoseNow(t, true));
      try { await ctx.walk(at.x, at.z); ctx.face(to.x, to.z); await woodTurnedRound(ctx); } finally { stop(); }
    }
// Laid back where it lay
async function woodToolBack(ctx, t, hands) {
      const { at, to } = t.userData.from;
      await woodToolWalk(ctx, t, at, to);
      t.userData.oneHand = t.userData.handTool === 'clamp';
      woodToolBend(t);
      await woodGougeMove(ctx, t, 800, g => { woodToolLay(g, g.userData.home); g.scale.setScalar(1); });
      woodGougeFollow(t, null);
      woodToolHome(t);
      if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj === t) keloHeldTool.obj = null;
      clearKeloReach(hands);
      indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
      await ctx.wait(250);
    }
function woodToolHome(t) { t.userData.oneHand = false; woodGougeFollow(t, null); woodToolLay(t, t.userData.home); t.scale.setScalar(1); }
// The strokes: where the tool is at t seconds of the work, k of the step done (O: the board's top at its middle, world;
// f: his facing; L, T: the board's length and thickness, metres). Returns how far his body goes with it (his own x)
function woodToolStroke(t, kind, O, f, L, T, tt, k) {
      const c = Math.cos(f), s = Math.sin(f), at = (x, y, z) => _wtP.set(O.x + (x * c + z * s) * WOOD_U, O.y + y * WOOD_U, O.z + (-x * s + z * c) * WOOD_U);
      const ease = e => e * e * (3 - 2 * e);
      if (kind === 'plane') {
        // (the push toward his left, 1.3 s; then lifted a little and drawn back, 0.9 s)
        const A = Math.max(0.08, Math.min(0.24, L / 2 - 0.07)), p = (tt / 2.2) % 1, push = p < 0.6, e = push ? ease(p / 0.6) : 1 - ease((p - 0.6) / 0.4);
        const x = -A + 2 * A * e;
        woodToolAt(t, at(x, push ? 0 : 0.014 * Math.sin(Math.PI * (p - 0.6) / 0.4), 0), f);
        return { shift: x * 0.6, chips: push && p > 0.1 && p < 0.52, x };
      }
      if (kind === 'saw') {
        // (across the board, the teeth level and sinking through it as the step goes on, never into the bench)
        const w = Math.sin(tt * Math.PI * 2 * 0.85);
        woodToolAt(t, at(-0.21, -T * 0.92 * Math.min(1, k * 1.05), 0.07 + 0.11 * w), f - Math.PI / 2);
        return { shift: 0, chips: Math.cos(tt * Math.PI * 2 * 0.85) > 0.3, x: -0.21 };
      }
      if (kind === 'chisel') {
        const p = (tt / 1.6) % 1, e = p < 0.55 ? ease(p / 0.55) : 1 - ease((p - 0.55) / 0.45);
        woodToolAt(t, at(-0.02 + 0.045 * e, 0.001 + (p < 0.55 ? 0 : 0.008 * Math.sin(Math.PI * (p - 0.55) / 0.45)), 0.01), f, -0.30);
        return { shift: 0.02 * e, chips: p > 0.2 && p < 0.5, x: 0.02 };
      }
      if (kind === 'block') {
        const x = -L / 4 + Math.max(0.06, L / 4 - 0.07) * Math.sin(tt * Math.PI * 2 * 0.8);
        woodToolAt(t, at(x, 0, 0), f);
        return { shift: x * 0.25, chips: true, x };
      }
      // the rule: laid along the board, moved up to its end, then to the next mark
      const e = ease(Math.min(1, (tt % 4) / 1.2)) * (1 - ease(Math.max(0, Math.min(1, ((tt % 4) - 2.8) / 1.2))));
      woodToolAt(t, at(0.05 * e, 0, 0), f);
      return { shift: 0, chips: false, x: 0 };
    }
// Where along the bench (its own metres) his two hands are at this tool's work: before them he stands, not before the middle of the board. The chisel lies along the
// board with both hands on its handle's side: from the middle he leaned over to them as far as he can, 0.5 rad, and his chest was in the bench's edge (BUG-806)
function woodToolHandsX(ctx, t, name, O, f, L, T) {
      const g = t.userData.grips, at = t.position.clone(), q = t.quaternion.clone(), sc = t.scale.clone();
      woodToolStroke(t, name, O, f, L, T, 0, 0); t.updateWorldMatrix(true, true);
      const F = ctx.model.userData.glb, xs = [g.r, g.l].filter(Boolean).map(n => F.worldToLocal(n.getWorldPosition(new THREE.Vector3())).x);
      t.position.copy(at); t.quaternion.copy(q); t.scale.copy(sc); t.updateWorldMatrix(true, true);
      return xs.reduce((a, v) => a + v, 0) / xs.length;
    }
// One step of the bench work with its tool: taken off the bench, used on the board, laid back. False: no tool for it here
async function woodToolWork(ctx, title, speech, kind, ms, target) {
      const name = WOOD_TOOL_FOR[kind], u = ctx.model && ctx.model.userData, t = name && u && u.tools && u.tools[name], def = ctx.def;
      if (!t || !u.workMark || !target || target === ctx.model || !target.parent || !def || !def.at || typeof indoorTrip === 'undefined' || !indoorTrip.pos || typeof keloGroup === 'undefined') return false;
      ctx.say(title, speech);
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();   // (the board he laid down lies still)
      const F = u.glb, box = new THREE.Box3().setFromObject(target), O = new THREE.Vector3(), f = Math.atan2(-Math.sin(def.at.ry || 0), -Math.cos(def.at.ry || 0));
      box.getCenter(O); O.y = box.max.y;
      const size = box.getSize(new THREE.Vector3()), across = Math.abs(Math.cos(f)) > 0.7, L = (across ? size.x : size.z) / WOOD_U, T = size.y / WOOD_U;
      const c = F.worldToLocal(O.clone()), sx = name === 'chisel' ? woodToolHandsX(ctx, t, name, O, f, L, T) : c.x, work = woodAt(def, sx, c.z + WOOD_TOOL_STAND[name]), look = woodAt(def, sx, c.z);
      let working = false;
      const hx = name === 'saw' ? 0.02 : Math.min(0.24, L / 2 - 0.05);
      const hold = q => (working ? q.set(O.x + hx * Math.cos(f) * WOOD_U, O.y, O.z - hx * Math.sin(f) * WOOD_U) : null);
      const hands = woodToolHands(t, hold);
      try {
        await woodToolTake(ctx, t, hands);
        await woodToolWalk(ctx, t, work, look);
        // (upright at the saw: bent over the board his chin was 3.8 cm in its handle)
        if (name !== 'saw' && typeof routerLean === 'function') routerLean(t.userData.mid);
        working = true;
        const p0 = { x: indoorTrip.pos.x, z: indoorTrip.pos.z };
        let shift = 0, tt = 0, k = 0;
        const go = (time, kk) => {
          tt = time; k = kk;
          const r = woodToolStroke(t, name, O, f, L, T, tt, k);
          // (his weight goes along with a long stroke, his feet stay)
          shift = r.shift;
          indoorTrip.pos.x = p0.x + shift * Math.cos(f) * WOOD_U; indoorTrip.pos.z = p0.z - shift * Math.sin(f) * WOOD_U;
          return r;
        };
        const s0 = woodToolStroke(t, name, O, f, L, T, 0, 0).shift, back = tr => { indoorTrip.pos.x = p0.x + tr * Math.cos(f) * WOOD_U; indoorTrip.pos.z = p0.z - tr * Math.sin(f) * WOOD_U; };
        woodToolCarry(t);
        const ran0 = keloClock();
        await woodGougeMove(ctx, t, 700, g => { woodToolStroke(g, name, O, f, L, T, 0, 0); back(s0 * Math.min(1, ran0() / 700)); });
        const dust = new THREE.Vector3();
        await ctx.animate(ms / woodFillSpeed, (kk, time) => {
          woodGougeFollow(t, null);
          const r = go(Number.isFinite(time) ? time : kk * ms / 1000, kk);
          if (r.chips && kk > 0.05 && kk < 0.97 && typeof sawdust === 'function') sawdust(ctx.model, dust.set(c.x + (across ? -r.x : 0), c.y + 0.004, c.z).multiplyScalar(WOOD_U));
        });
        woodGougeFollow(t, null);
        const s1 = shift, ran1 = keloClock();
        await woodGougeMove(ctx, t, 600, g => { woodToolCarry(g); back(s1 * (1 - Math.min(1, ran1() / 600))); });
        back(0);
        working = false;
        await woodToolBack(ctx, t, hands);
      } finally {
        if (keloHeldTool.obj === t) keloHeldTool.obj = null;
        clearKeloReach(hands);
        if (t.parent) woodToolHome(t);
        indoorTrip.pose = null;
      }
      return true;
    }

// --- The glued-up piece clamped: each clamp from the table's end, over the piece, its jaw closed, and off again after ----
// Where clamp i sits on the piece: over its top, the jaws down either side of it. Null: wider than the clamp opens
function woodClampSeat(piece, i) {
      const b = new THREE.Box3().setFromObject(piece), W = (b.max.x - b.min.x) / WOOD_U, D = b.max.z - b.min.z;
      if (b.isEmpty() || W > 0.66 || W < 0.05) return null;
      return { W, at: new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y + 0.026 * WOOD_U, (b.min.z + b.max.z) / 2 + (i ? -0.28 : 0.28) * D) };
    }
function woodClampOpen(t, W) { const j = t.userData.jaw; if (j) j.position.x = Math.max(-0.30, Math.min(0.36, W - 0.34)); }
// (its fixed jaw to his left, the handle to his right; upside down, the jaws hanging)
function woodClampSet(t, S, f) {
      const off = (0.34 - S.W / 2) * WOOD_U;
      woodToolAt(t, _wtP.set(S.at.x - Math.cos(f) * off, S.at.y, S.at.z + Math.sin(f) * off), f + Math.PI, 0, Math.PI);
    }
async function woodClampUp(ctx, piece, on) {
      const u = ctx.model.userData, def = ctx.def, T = u.tools;
      if (!T || !piece || !T.clamp1 || !T.clamp2 || !woodClampSeat(piece, 0) || typeof indoorTrip === 'undefined' || !indoorTrip.pos) return false;
      const f = Math.atan2(-Math.sin(def.at.ry || 0), -Math.cos(def.at.ry || 0)), stand = woodAt(def, 0, WOOD_FLOOR[def.key].st[1]), look = woodAt(def, 0, 0);
      for (const [i, t] of (on ? [T.clamp1, T.clamp2] : [T.clamp2, T.clamp1]).entries()) {
        const n = on ? i : 1 - i, hands = woodToolHands(t), seat = woodClampSeat(piece, n);
        if (!seat) return false;
        ctx.say(on ? `Clamp ${n + 1} on` : `Clamp ${n + 1} off`, on && !n ? 'Snug, not crushed. Even pressure on the joints.' : null);
        try {
          if (on) {
            await woodToolTake(ctx, t, hands, { x: -1.02, z: t.position.z });
            await woodToolWalk(ctx, t, stand, look);
            routerLean(t.userData.mid);
            const j0 = t.userData.jaw ? t.userData.jaw.position.x : 0;
            await ctx.animate(400, k => { if (t.userData.jaw) t.userData.jaw.position.x = j0 + (Math.min(0.36, seat.W - 0.30) - j0) * k; });
            await woodGougeMove(ctx, t, 900, g => woodClampSet(g, seat, f));
            await ctx.animate(1400, k => woodClampOpen(t, seat.W + 0.04 * (1 - k)));
            woodGougeFollow(t, null);
          } else {
            indoorTrip.pose = null;
            await ctx.walk(stand.x, stand.z); ctx.face(look.x, look.z); await woodTurnedRound(ctx);
            setKeloReach(hands, 600000, { held: true });
            const mid = t.userData.mid || (() => { const p = hands(); return p ? _wtO.copy(p.l).add(p.r).multiplyScalar(0.5) : null; });
            t.userData.mid = mid;
            routerLean(mid);
            await woodHandsOn(ctx, hands);
            keloHeldTool.obj = t;
            await ctx.animate(900, k => woodClampOpen(t, seat.W + 0.04 * k));
            await woodGougeMove(ctx, t, 900, woodToolCarry, 0.28);
            await woodToolBack(ctx, t, hands);
          }
        } finally {
          if (keloHeldTool.obj === t) keloHeldTool.obj = null;
          clearKeloReach(hands);
          indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
        }
        await ctx.wait(250);
      }
      return true;
    }
// Whatever stopped the job: the clamps never stay hanging where the piece was
function woodClampsHome(ctx) {
      const T = ctx && ctx.model && ctx.model.userData.tools;
      if (T) Object.values(T).forEach(t => { if (t.userData.handTool === 'clamp' && t.parent) woodToolHome(t); });
    }
