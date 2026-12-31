// Long tools at their real length in his hands: shovel, spade, rake, broom, mop, hoe, snow shovel, pickaxe, axe,
// sledge, jackhammer, hockey stick, fishing rod and skis. Loaded after js/kelo-handoff.js.
//
// Where the handle runs, how long it is and which end is the head are read off the model itself (keloLongShape), so
// a hand is always on the drawn handle. Every frame the tool's place is worked out first, in his own frame
// (keloLongPose): carried slanted across his front with its head just off the ground, or, for a shovel or rake at
// work, along the keys below in step with his digging clip, its head on the drawn ground. His arms then reach for the
// two grips (keloLongReach, handed to js/kelo-ik.js by keloHandoffReach), and the tool is set on his palms where they
// really ended up (keloLongHold, called by keloHoldInHands).
//
// Distances are game units (1.6 a metre) for his classic body; +x is keloRightArm's side, +z is ahead of him (so -x, where
// keloLeftArm hangs, is really his right: the names are swapped all through the game; tests/arms-crossed.js checks).

const KELO_LONG_KINDS = [
  { kind: 'jack', re: /jack ?hammer/ },
  { kind: 'axe', re: /pick ?axe?\b|mattock|sledge ?hammer|splitting maul|\baxe\b/ },
  { kind: 'rake', re: /\brake\b|\blute\b|\bhoe\b|bull float/ },
  { kind: 'dig', re: /shovel|\bspade\b|pitch ?fork/ },
  { kind: 'sweep', re: /\bbroom\b|\bmop\b|hockey stick/ },
  { kind: 'rod', re: /(fishing|fly|spinning|casting) (rod|pole)/ },
  { kind: 'skis', re: /\bskis\b/ }
];
const KELO_LONG_NOT = /^(parts kit|tools for|set of|kit of|box of|bundle of|bag of)\b|\b(toy|model|kit|set|rack|holder|stand|boots?|wax|goggles|bucket|pail|excavator|loader|head|bits?|jet|water)\b/;
// t (clip seconds), tipY (its head above the ground), his right hand x y z, turn (its head to his right), roll, slide (his
// hands down the handle)
const KELO_LONG_WORK = {
  dig: [
    [0, 0, 0.06, 1.5, 0.44, -0.1, 0, 0], [0.3, 0.3, 0.06, 1.56, 0.44, -0.05, 0, 0], [0.36, 0.05, 0.055, 1.46, 0.56, -0.02, 0, 0], [0.48, -0.16, 0.05, 1.37, 0.69, 0, 0, 0],
    [0.62, -0.16, 0.05, 1.33, 0.67, 0, 0, 0], [1.05, 0.42, 0.02, 1.36, 0.44, 0.05, 0, 0], [1.35, 0.5, 0.08, 1.4, 0.44, 0.15, 0, 0],
    [1.55, 0.85, -0.02, 1.42, 0.48, -0.75, -0.9, 0], [1.8, 0.7, -0.04, 1.42, 0.48, -0.85, -1.3, 0], [2.3, 0, 0.06, 1.5, 0.44, -0.1, 0, 0]],
  digRest: [
    [0, 0, 0.06, 1.5, 0.44, -0.1, 0, 0], [0.6, 0, 0.06, 1.52, 0.48, 0, 0, 0], [1.7, 0, 0.06, 1.52, 0.48, 0, 0, 0], [2.4, 0, 0.06, 1.5, 0.44, -0.1, 0, 0]],
  rake: [
    [0, 0, 0.05, 1.56, 0.44, -0.12, 0, 0], [0.28, 0.1, 0.05, 1.45, 0.54, 0.05, 0, 0], [0.55, 0, 0.05, 1.32, 0.62, 0.13, 0, 0],
    [1.25, 0, 0.03, 1.62, 0.44, -0.12, 0, 0], [1.52, 0.1, 0.02, 1.45, 0.54, -0.2, 0, 0], [1.8, 0, 0.0, 1.32, 0.62, -0.42, 0, 0],
    [2.5, 0, 0.05, 1.62, 0.44, 0.1, 0, 0], [2.8, 0, 0.05, 1.56, 0.44, -0.12, 0, 0]]
};
const KELO_LONG_LIFT = 4;          // units/s: how fast it is lifted over something
const KELO_LONG_FIX = 4;           // rad/s: how fast the line of his palms may turn it off its planned way
const KELO_LONG_SEP = 0.24;       // between his fists on the handle
const KELO_LONG_DOOR = 0.52;      // half of a 0.9 m doorway, less the sway of his walk

const KELO_LONG_TOP = 3.0;         // how high above his feet the top of one held head up may be indoors (1.87 m)
const KELO_LONG_WIDE = 0.25;      // half the width of a head that is turned along his way when carried, not across

const keloLong = { obj: null, state: null, was: null, inside: 0, lie: null, fade: 1, R: new THREE.Vector3(), L: new THREE.Vector3(), q: new THREE.Quaternion(),
  R0: new THREE.Vector3(), L0: new THREE.Vector3(), A: new THREE.Vector3(0, -1, 0), A0: new THREE.Vector3(), q0: new THREE.Quaternion(), d: 0, d0: 0, fadeS: 0.35, y0: 1e9, ground: 0, arm: 0, oneHand: false, over: NaN, fresh: false, fix: new THREE.Quaternion(), fixOf: null,
  gm: new THREE.Matrix4(), hasGm: false, reach: { l: null, r: null, w: 0 },
  wade: { on: false, w: 0, P: new THREE.Vector3(), q: new THREE.Quaternion(), R: new THREE.Vector3(), arm: { P: new THREE.Vector3(), q: new THREE.Quaternion(), R: 0, off: 0 } } };
const _klA = new THREE.Vector3(), _klN = new THREE.Vector3(), _klW = new THREE.Vector3(), _klP = new THREE.Vector3(), _klPl = new THREE.Vector3(),
  _klT = new THREE.Vector3(), _klQ = new THREE.Quaternion(), _klQ2 = new THREE.Quaternion(), _klQ3 = new THREE.Quaternion(), _klQ4 = new THREE.Quaternion(), _klR1 = new THREE.Vector3(), _klM = new THREE.Matrix4(), _klE = new THREE.Euler(),
  _klRw = new THREE.Vector3(), _klLw = new THREE.Vector3(), _klKey = new Float32Array(7);

function keloLongKind(obj) {
      if (!obj) return null;
      const u = obj.userData;
      if (u.longKind !== undefined) return u.longKind;
      const n = String(u.itemName || '').toLowerCase(), pair = /skis and (ski )?poles/.test(n);
      let k = null;
      if (n && !KELO_LONG_NOT.test(n) && (pair || !/,|&|\band\b/.test(n))) k = KELO_LONG_KINDS.find(e => e.re.test(n)) || null;
      if (/^(?!.*toy).*\btripod ladder\b/.test(n)) { u.bySide = true; return (u.longKind = 'bar'); }   // (wider than a bar, and he takes it by its two rails: js/farmpick.js)
      if (!k && u.realModelPending) return null;                       // (its shape is not known yet)
      return (u.longKind = k ? k.kind : keloLongBar(obj) ? 'bar' : null);
    }
// A plank, a pipe, a pole: at its real size longer than he can hold between his palms, and slim. (metres)
const KELO_BAR = { long: 1.25, slim: 0.42, board: 0.62 };   // (board: a surfboard, stood on its tail and leaned ahead of him too: across him it goes through no door)
function keloLongBar(obj) {
      const m = obj.userData.realSize ? 1 : typeof itemRealLong === 'function' ? itemRealLong(obj) / ITEM_LIFE_SCALE : 0;   // (metres to one of its units)
      if (!m || !obj.userData.realSize && m * ITEM_LIFE_SCALE === 1 || obj.userData.ownSize || !obj.children.length) return false;
      const parent = obj.parent, p = obj.position.clone(), q = obj.quaternion.clone(), sc = obj.scale.x || 1;
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.updateMatrixWorld(true);
      const s = new THREE.Box3().setFromObject(obj, true).getSize(new THREE.Vector3()).multiplyScalar(m / sc).toArray().sort((a, b) => b - a);
      obj.position.copy(p); obj.quaternion.copy(q);
      if (parent) parent.add(obj);
      obj.updateMatrixWorld(true);
      return s[0] > KELO_BAR.long && s[1] < (/surf ?board|long ?board|paddle ?board/i.test(obj.userData.itemName || '') ? KELO_BAR.board : KELO_BAR.slim);
    }

// The tool's own shape, in its model's units: its long axis toward the head, two points on the middle of the
// handle, where the head ends, how wide it is. Read again when the real model takes the drawn one's place.
function keloLongShape(obj) {
      const u = obj.userData, key = (u.realModelPending ? 'p' : 'r') + obj.children.length;
      if (u.longShape && u.longShape.key === key) return u.longShape;
      const parent = obj.parent, p = obj.position.clone(), q = obj.quaternion.clone(), s = obj.scale.clone();
      const riders = obj.children.filter(c => c.userData.rider);   // (another tool carried with it: jobBundle, js/jobtools.js)
      if (parent) parent.remove(obj);
      riders.forEach(c => obj.remove(c));
      obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.setScalar(1);
      obj.updateMatrixWorld(true);
      const tris = [];
      obj.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || (o.userData && o.userData.isLabel)) return;
        const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count;
        for (let i = 0; i < n; i++) { _klT.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); tris.push(_klT.x, _klT.y, _klT.z); }
      });
      obj.position.copy(p); obj.quaternion.copy(q); obj.scale.copy(s);
      riders.forEach(c => obj.add(c));
      if (parent) parent.add(obj);
      obj.updateMatrixWorld(true);
      if (!tris.length) return null;
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < tris.length; i++) { const c = i % 3; if (tris[i] < lo[c]) lo[c] = tris[i]; if (tris[i] > hi[c]) hi[c] = tris[i]; }
      const size = [0, 1, 2].map(c => hi[c] - lo[c]);
      const ax = size[1] >= size[0] && size[1] >= size[2] ? 1 : size[0] >= size[2] ? 0 : 2, up = ax === 1 ? 2 : 1, side = 3 - ax - up, len = size[ax];
      // what a cut across it at `f` of its length looks like: the middle and the widths
      const cut = f => {
        const at = lo[ax] + len * f, a = [1e9, 1e9], b = [-1e9, -1e9];
        for (let i = 0; i < tris.length; i += 9) for (let e = 0; e < 3; e++) {
          const i0 = i + e * 3, i1 = i + ((e + 1) % 3) * 3, d0 = tris[i0 + ax] - at, d1 = tris[i1 + ax] - at;
          if (d0 * d1 > 0 || d0 === d1) continue;
          const k = d0 / (d0 - d1);
          [up, side].forEach((c, j) => { const v = tris[i0 + c] + (tris[i1 + c] - tris[i0 + c]) * k; if (v < a[j]) a[j] = v; if (v > b[j]) b[j] = v; });
        }
        return a[0] > b[0] ? null : { f, up: (a[0] + b[0]) / 2, side: (a[1] + b[1]) / 2, w: b[1] - a[1], h: b[0] - a[0], big: Math.max(b[0] - a[0], b[1] - a[1]) };
      };
      const cuts = [];
      for (let i = 0; i < 24; i++) { const c = cut((i + 0.5) / 24 + 0.0007); if (c) cuts.push(c); }
      const big = part => Math.max(0, ...cuts.filter(part).map(c => c.big));
      let head = big(c => c.f > 0.75) > big(c => c.f < 0.25) ? 1 : 0;
      const kind = keloLongKind(obj);
      if (kind === 'rod') head = 1 - head;                       // (the reel is at the thick end, the tip is the work end)
      if (kind === 'bar' && /flag ?(pole|staff)/i.test(u.itemName || '')) head = 1 - head;   // (its ball goes up)
      if (u.bySide) head = 1 - head;                             // (a ladder's top)
      if (kind === 'jack') head = 0;                             // (its handlebar is the wide end)
      const fromHead = c => head ? 1 - c.f : c.f;
      // the handle: the two slimmest cuts well apart, away from the head
      const slim = (a, b) => cuts.filter(c => fromHead(c) >= a && fromHead(c) < b).sort((x, y) => x.w + x.h - y.w - y.h)[0];
      let c1 = slim(0.35, 0.6), c2 = slim(0.6, 0.98);
      if (kind === 'skis' || kind === 'bar' || !c1 || !c2) {
        // (a bar's own body, not a surfboard's fin or its turned-up nose: his palms stood 18 cm off it)
        const mids = kind === 'bar' ? cuts.filter(c => c.f > 0.3 && c.f < 0.7).sort((x, y) => x.h - y.h) : [], b = mids[mids.length >> 1];
        const m = { up: b ? b.up : (lo[up] + hi[up]) / 2, side: (lo[side] + hi[side]) / 2, w: size[side], h: b ? b.h : size[up] }; c1 = { ...m, f: 0.25 }; c2 = { ...m, f: 0.75 };
      }
      // (the middle of the handle at a distance d from the head's end)
      const pt = d => {
        const f = head ? 1 - d / len : d / len, k = (f - c1.f) / (c2.f - c1.f), v = [0, 0, 0];
        v[ax] = lo[ax] + len * f; v[up] = c1.up + (c2.up - c1.up) * k; v[side] = c1.side + (c2.side - c1.side) * k;
        return new THREE.Vector3(v[0], v[1], v[2]);
      };
      const toward = new THREE.Vector3().setComponent(ax, head ? 1 : -1), top = new THREE.Vector3().setComponent(up, 1);
      const headW = kind === 'bar' ? 0 : Math.max(0, ...cuts.filter(c => fromHead(c) < 0.25).map(c => c.w), 0);   // (a bar has no head)
      // how far its head hangs below the line of the handle (a rake's teeth)
      let under = 0;
      if (kind !== 'skis' && kind !== 'rod' && kind !== 'bar') for (let i = 0; i < tris.length; i += 3) {
        const d = head ? hi[ax] - tris[i + ax] : tris[i + ax] - lo[ax];
        if (d < len * 0.12) under = Math.max(under, pt(d).getComponent(up) - tris[i + up]);
      }
      // which side of the handle its edge is on (an axe), 0 for a pickaxe's two points
      let edge = 0;
      const eg = cuts.filter(c => fromHead(c) < 0.25).sort((x, y) => y.w - x.w)[0];
      if (eg && kind === 'axe') { const o = eg.side - pt(head ? (1 - eg.f) * len : eg.f * len).getComponent(side); if (Math.abs(o) > eg.w * 0.12) edge = Math.sign(o * toward.clone().cross(top).getComponent(side)); }
      const S = { key, len, pt, headW, edge, wide: kind === 'bar' ? size[side] : 0, wideAt: d => (cuts.length ? cuts.reduce((a, c) => (Math.abs(fromHead(c) - d / len) < Math.abs(fromHead(a) - d / len) ? c : a)).w : size[side]), thick: Math.min(c2.w, c2.h), ax, under,
        // (a surfboard is bowed from nose to tail: how far its middle is off that straight line there, not where its fins are)
        bowAt: d => { const q = cuts.filter(c => c.h < Math.min(c2.w, c2.h) * 1.25), x = d / len; if (!q.length) return 0; let a = null, b = null; for (const c of q) { const f = fromHead(c); if (f <= x && (!a || f > fromHead(a))) a = c; if (f >= x && (!b || f < fromHead(b))) b = c; } const y = c => c.up - pt(fromHead(c) * len).getComponent(up); return !a ? y(b) : !b ? y(a) : a === b ? y(a) : y(a) + (y(b) - y(a)) * (x - fromHead(a)) / (fromHead(b) - fromHead(a)); },
        // turns the model so its head points along +y and its top faces +z
        toFrame: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(toward.clone().cross(top), toward, top)).invert() };
      return (u.longShape = S);
    }

// How his hands are used now: 'work' (a keyed shovel or rake), 'swing' (the clip's own arms swing a pickaxe or axe) or 'carry'
function keloLongState(kind) {
      const cur = typeof keloClip !== 'undefined' && keloClip.cur;
      if (!cur || cur.phase === 'out' || cur.A.mode !== 'dig' || cur.A.hand) return 'carry';
      const act = cur.A.name;
      if (kind === 'jack') return act === 'jackhammer' ? 'jack' : 'carry';
      if (act === 'pick' || act === 'chop') return 'swing';
      if (kind === 'sweep') return 'rake';   // (its head stays on the floor, whatever the clip)
      return KELO_LONG_WORK[cur.clip.name] && (kind === 'dig' || kind === 'rake') ? cur.clip.name : 'carry';
    }

function keloLongKeys(name, t) {
      const K = KELO_LONG_WORK[name];
      let i = 0;
      while (i < K.length - 2 && t >= K[i + 1][0]) i++;
      const k = smoothstep((t - K[i][0]) / (K[i + 1][0] - K[i][0]));
      for (let c = 0; c < 7; c++) _klKey[c] = K[i][c + 1] + (K[i + 1][c + 1] - K[i][c + 1]) * k;
      return _klKey;
    }

// The tool's turn from the way its head points and the way its top faces (both in his frame)
function keloLongTurn(A, N, S, out) {
      N.addScaledVector(A, -N.dot(A)).normalize();
      _klW.crossVectors(A, N);
      return out.setFromRotationMatrix(_klM.makeBasis(_klW, A, N)).multiply(S.toFrame);
    }

// What is under the low end of the tool. In a building also what it would swing into there: a belt, a bench, a crate up to
// 0.9 m high, looked for a step ahead of him too (the feet's own probe, keloIkGroundAt, only sees a stair's height up)
const KELO_LONG_OVER = 1.0, KELO_LONG_LOOK = 1.44;
const _klRay = new THREE.Raycaster(), _klFrom = new THREE.Vector3(), _klDown = new THREE.Vector3(0, -1, 0);
function keloLongFloorAt(x, z, y0) {
      const g = keloLongIndoors() && indoorTrip.site && indoorTrip.site.group;
      if (!g) { const y = typeof keloIkGroundAt === 'function' ? keloIkGroundAt(x, z, y0) : y0; return Number.isFinite(y) ? y : y0; }
      const yaw = keloGroup.rotation.y;
      let top = -1e9;
      for (let i = 0; i < 2; i++) {
        _klRay.set(_klFrom.set(x + Math.sin(yaw) * 0.35 * i, y0 + KELO_LONG_LOOK, z + Math.cos(yaw) * 0.35 * i), _klDown);
        _klRay.near = 0; _klRay.far = KELO_LONG_LOOK + 0.7;
        const hit = _klRay.intersectObject(g, true).find(h => h.face && keloIkShown(h.object));
        if (hit) top = Math.max(top, hit.point.y);
      }
      return top > -1e8 ? top : y0;
    }

// On a trip into a building: doors, shelves and lamps around him
function keloLongIndoors() { return typeof indoorTrip !== 'undefined' && indoorTrip.active; }
// (all of LA is one such trip: on its streets and its beach there is no door ahead of him. He carried the surfboard by its tail, 2.7 m of it
// out in front, from the shop to the water and back)
function keloLongUnderRoof(obj) { return !(obj && obj.userData.roomAbove) && keloLongIndoors() && !(typeof laTrip !== 'undefined' && laTrip.phase === 'la' && !laTrip.room); }

// A surfboard under his arm (obj.userData.underArm: js/lacoast.js, down the sand and back): on its edge along his side, nose ahead, its upper rail in his
// armpit, his palm flat on its outer face and his elbow out round it; his other arm swings free. How far out it hangs goes by how wide he is there
// (his skin): the widest of his chest and hips, his arms left out
const KELO_ARM_CARRY = { rail: 0.27, hand: -0.22, gap: 0.05, nose: 0.05, fade: 1.7 };   // (its upper rail so far under his shoulder; his palm so far under its middle, so above it: lower down his arm is stretched and goes through it; gap: between it and his side)
// And in the water (obj.userData.wade, js/lacoast.js): as it deepens round him the board tips over outward out of his armpit on to it, its deck up, his palm goes over its
// upper rail and on to the deck, and it swims along beside him. dry, wet: so deep (u) it begins and is done; rate: at the most so much of it a second; side, ahead: where it
// swims, its near rail so far from his ribs and its middle so far ahead of him; on: how far in from the near rail his palm lies then
const KELO_WADE = { dry: 0.42, wet: 0.84, rate: 0.75, side: 0.12, ahead: 0.35, on: 0.33, draft: 0.07 };
// A ladder (obj.userData.bySide): level along his side on its edge, his fist shut round its upper rail at its middle, its top ahead and its
// steps toward him (so it stands up before him the right way round, js/farmpick.js), his other arm free. Upright before him his knee went 6 cm into its rail at every step. y: how high his fist is, on = its rail so far in from
// its edge (half a rail); gap: from his ribs
const KELO_SIDE_CARRY = { y: 1.12, gap: 0.05, on: 0.021, z: 0.06, fade: 1.3 };
const KELO_PALM_HALF = 0.045;   // (his hand is so thick to either side of the middle of his palm, u: what he holds between his palms begins there)
const keloLongRibsOf = { skin: null, n: 0, x: 0.3, left: 0, at: 0 };   // (left: a dragon's wings move as he goes: looked at so many times more, the widest counts)
// How far his face and chest stand out ahead of him in the skin he has on, and how far his head reaches round its middle (a dragon's snout)
const keloLongFrontOf = { skin: null, n: 0, z: 0.36, r: 0.37 };
function keloLongFront() {
      const F = keloLongFrontOf, skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : '', n = keloBody.children.length + keloHead.children.length; if (F.skin === skin && F.n === n) return F;
      if (F.skin !== skin) { F.z = 0.36; F.r = 0.37; }   // (looked at again as he bends over the board or lies on it: never less than it was, or the snout goes through it all the way home)
      F.skin = skin; F.n = n;
      const v = new THREE.Vector3(), mb = keloBody.matrixWorld.clone().invert(), mh = keloHead.matrixWorld.clone().invert(), fx = typeof skinEffectParts === 'function' ? skinEffectParts() : new Set(), arms = new Set([keloLeftArm, keloRightArm]);
      const go = (o, head) => {
        if (!o.visible || arms.has(o) || fx.has(o)) return; head = head || o === keloHead;
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(head ? mh : mb); if (v.x < 0.12 && v.x > -0.3) F.z = Math.max(F.z, v.z); if (head && v.z > 0) F.r = Math.max(F.r, Math.min(0.75, Math.hypot(v.x, v.y - 0.3, v.z))); }
        for (const c of o.children) go(c, head);
      };
      go(keloBody, false); F.z = Math.min(0.72, F.z); return F;
    }
function keloLongRibs() {
      const R = keloLongRibsOf, skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : '';   // (the one he has on)
      const now = performance.now(), same = R.skin === skin && R.n === keloBody.children.length;
      if (same && (!R.left || now < R.at)) return R.x;
      if (!same) { R.left = 12; R.x = 0.3; }
      R.left--; R.at = now + 230;
      R.skin = skin; R.n = keloBody.children.length;
      const v = new THREE.Vector3(), inv = keloBody.matrixWorld.clone().invert(), top = keloRightArm.position.y, not = new Set([keloLeftArm, keloRightArm, keloHead, keloLeftLeg, keloRightLeg])   /* (in his body's own frame: the same however he stands just now) */; let most = R.x;
      const fx = typeof skinEffectParts === 'function' ? skinEffectParts() : new Set();   // (the snow round an ice king is no part of his ribs)
      const go = o => {
        if (not.has(o) || !o.visible || fx.has(o)) return;
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (P) { const m = o.matrixWorld.clone().premultiply(inv); for (let i = 0; i < P.count; i += P.count > 3000 ? 3 : 1) { v.fromBufferAttribute(P, i).applyMatrix4(m); if (v.y > top - 1.1 && v.y < top - 0.2 && Math.abs(v.z) < 0.7) most = Math.max(most, v.x); } }
        for (const c of o.children) go(c);
      };
      go(keloBody);
      return (R.x = Math.min(0.54, most));
    }

// How far under its middle his palm is (above it: less than 0): the wider he is there the nearer its upper rail, or his arm would be stretched through it
const keloLongPalmAt = ribs => KELO_ARM_CARRY.hand - 0.5 * Math.max(0, Math.min(0.3, ribs - 0.3));
// The board on the water beside him as it is at `w` (0: under his arm, 1: afloat): its middle P and turn q, and his palm R, all in his own frame. arm: where it is under his
// arm (P, q); wide, thick: its measures as held; y: how high the water stands over his feet
const _kwdQ = new THREE.Quaternion(), _kwdV = new THREE.Vector3();
function keloLongWadeAt(w, arm, wide, thick, y, ribs, out) {
      const C = KELO_WADE, e = (a, b) => smoothstep((w - a) / (b - a)), turn = e(0.22, 0.95) * Math.PI / 2, low = e(0, 0.8), h = wide / 2, sn = Math.sin(turn), cs = Math.cos(turn);
      // (it turns about its lower rail, the one by his leg, and that rail comes up to the water)
      const x = arm.P.x + (ribs + C.side + thick / 2 - arm.P.x) * low, y0 = arm.P.y - h, ry = y0 + (y + C.draft - thick / 2 - y0) * low;
      out.P.set(x + h * sn, ry + h * cs, arm.P.z + (C.ahead - arm.P.z) * low);
      out.q.copy(arm.q).premultiply(_kwdQ.setFromAxisAngle(_kwdV.set(0, 0, 1), -turn));
      // (his palm: up its outer face, over the rail, and in over the deck. u: from the near rail; n: out from its middle plane, the outer face +)
      const over = e(0.12, 0.34), top = e(0.3, 0.46), n0 = Math.max(arm.off, thick / 2 + KELO_PALM_HALF + 0.02), u0 = h - keloLongPalmAt(ribs), u = u0 + (wide + KELO_PALM_HALF + 0.02 - u0) * over + (C.on - wide - KELO_PALM_HALF - 0.02) * e(0.46, 0.9), n = arm.off + (n0 - arm.off) * over - 2 * n0 * top;
      out.R.set(x + u * sn + n * cs, ry + u * cs - n * sn, out.P.z + (arm.R - arm.P.z) * (1 - low) - 0.1 * low);
      return out;
    }
// How far to his side its middle swims
function keloLongWadeX(obj) { const S = keloLongShape(obj), sc = obj.scale.x; return (keloLong.ribs || keloLongRibs()) + KELO_WADE.side + S.thick * sc / 2 + S.wide * sc / 2; }
function keloLongWade(obj, dt) {
      const G = keloLong, u = obj.userData, W = G.wade; W.on = false;
      if (!u.wade) { u.wadeAt = 0; return; }
      const deep = Math.max(0, u.wade()), to = Math.max(0, Math.min(1, (deep - KELO_WADE.dry) / (KELO_WADE.wet - KELO_WADE.dry))), was = u.wadeAt || 0;
      const w = u.wadeAt = G.state === 'arm' && G.fade >= 1 ? was + Math.max(-KELO_WADE.rate * dt, Math.min(KELO_WADE.rate * dt, to - was)) : 0;
      if (!w) return;
      const S = keloLongShape(obj), sc = obj.scale.x; W.on = true; W.w = w;
      // (where its middle is under his arm: as keloLongHold sets it on his palm)
      _klW.copy(keloLongPoint(obj, G.d, _klP)).add(_klN.set(-G.inward, 0, G.half * (G.face || 1) + (G.bow || 0)).applyQuaternion(_klQ.copy(S.toFrame).invert())).applyQuaternion(G.q);
      const mid = keloLongPoint(obj, S.len * sc / 2, _klPl).applyQuaternion(G.q);
      W.arm.P.copy(G.R).sub(_klW).add(mid); W.arm.q.copy(G.q); W.arm.R = G.R.z; W.arm.off = G.R.x - W.arm.P.x;
      keloLongWadeAt(w, W.arm, S.wide * sc, S.thick * sc, deep, G.ribs, W);
      G.R.copy(W.R); G.q.copy(W.q);
      W.P.sub(keloLongPoint(obj, S.len * sc / 2, _klPl).applyQuaternion(W.q));   // (its own point, not its middle)
      G.arm *= 1 - 0.55 * smoothstep((w - 0.4) / 0.5);
      // (taken up off the water, it goes from where it lay to where it swims beside him)
      if (u.wadeFrom) {
        const F = u.wadeFrom; F.k = Math.max(0, F.k - dt / 0.6); const k = smoothstep(F.k);
        G.R.sub(W.P).applyQuaternion(_klQ.copy(W.q).invert()); W.P.lerp(F.p, k); W.q.slerp(F.q, k); G.R.applyQuaternion(W.q).add(W.P); G.R.y += 0.4 * k; if (!F.k) u.wadeFrom = null;   // (his palm over the same spot of its deck, and down on to it from above: straight from his side it went through the rail)
      }
    }

// How much thicker than the plain robot's his forearm is by the wrist (a cuff of ice): so much further off a board's face his palm is held, and his arm goes past it, not through it
const keloLongCuffOf = { skin: null, n: 0, more: 0 };
function keloLongCuff() {
      const C = keloLongCuffOf, skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : '', n = keloRightElbow.children.length; if (C.skin === skin && C.n === n) return C.more;
      C.skin = skin; C.n = n; let r = 0.06;
      const v = new THREE.Vector3(), inv = keloRightElbow.matrixWorld.clone().invert(), fx = typeof skinEffectParts === 'function' ? skinEffectParts() : new Set();
      const go = o => {
        if (o === keloRightHand || !o.visible || fx.has(o)) return;
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (v.y < -0.15) r = Math.max(r, Math.hypot(v.x, v.z)); }
        for (const c of o.children) go(c);
      };
      go(keloRightElbow); return (C.more = Math.min(0.1, r - 0.06));
    }
// How much of that he needs just now: under his arm all of it, and out from there until it stands before him (gone at once, his forearm went through it on the way)
const keloLongCuffed = (arm, G) => arm ? 1 : G.was === 'arm' ? 1 - smoothstep((G.fade - 0.7) / 0.3) : 0;
// He looks past a board that stands before him, a long snout to its side (js/kelo-ik.js): how far his head turns
function keloLongLookPast(dt) {
      const G = keloLong, D = typeof keloHand !== 'undefined' && keloHand.down, obj = keloLongHeld() || (D && D.stood ? D.obj : null), on = obj && keloLongFlat(obj)   /* (also as he stands it back in its rack) */ && !(G.state === 'arm' && G.fade > 0.45), to = on ? 1.35 * Math.max(0, keloLongFront().r - 0.37) : 0;
      return (G.look = dampTo(G.look || 0, to, 7, dt));
    }

// Where the tool goes this frame, in his own frame: his right hand's grip (R), his left's (L), its turn (q), and how
// far his right hand is from its head (d).
function keloLongPose(obj, dt) {
      const G = keloLong, S = keloLongShape(obj), kind = keloLongKind(obj);
      if (!S) return false;
      if (!obj.userData.carrySize) obj.userData.carrySize = new THREE.Vector3(0.3, 0.9, 0.2);   // (it hangs in his two hands: no leaning back as under a crate)
      const sc = obj.scale.x, len = S.len * sc, B = KELO_SHOULDER.y / 1.66, st = G.lie ? 'lie' : keloLongState(kind);
      const hw = S.headW * sc / 2, wide = hw > KELO_LONG_WIDE;
      const headUp = st === 'carry' && (kind === 'rod' || wide && len > 2 && kind !== 'axe' && kind !== 'jack' && kind !== 'skis'), arm = kind === 'bar' && st === 'carry' && Boolean(obj.userData.underArm), atSide = !arm && st === 'carry' && Boolean(obj.userData.bySide) && kind === 'bar', now = arm ? 'arm' : atSide ? 'side' : headUp ? 'up' : st;
      if (G.obj !== obj) { G.obj = obj; G.half = G.inward = NaN; G.state = null; G.fade = 1; G.ground = 0; G.y0 = 1e9; }
      if (G.state !== now) {
        const work = s => Boolean(KELO_LONG_WORK[s]);
        // (from one digging clip to the next the keys meet, so nothing is faded)
        if (G.state && !(work(G.state) && work(now))) {
          G.fadeS = now === 'arm' || G.state === 'arm' ? KELO_ARM_CARRY.fade : now === 'side' || G.state === 'side' ? KELO_SIDE_CARRY.fade : st === 'lie' ? 0.6 : G.state === 'lie' ? 0.75 : (G.state === 'up') !== headUp ? 0.8 : 0.35;   // (turned over end for end: slower)
          G.was = G.state; G.R0.copy(G.R); G.q0.copy(G.q); G.L0.copy(G.L); G.A0.copy(G.A); G.d0 = G.d; G.fade = 0; }
        G.state = now;
      }
      // (he drops into snow, or climbs out of it, from one frame to the next: the tool stays where it was)
      const y0 = keloGroup.position.y, first = G.y0 > 1e8;
      if (Math.abs(y0 - G.y0) < 0.6) { G.ground += G.y0 - y0; G.R0.y += G.y0 - y0; G.L0.y += G.y0 - y0; }
      G.y0 = y0;
      G.tipY = NaN;
      let sep = KELO_LONG_SEP, inward = 0;
      const pick = st === 'swing' && keloClip.cur.A.name === 'pick';
      if (st === 'lie') {
        // (down on the ground, or on its way there)
        // (it stays where it is as he goes down on his haunches: from the frame he stood in to the one he is in now)
        const E = G.lie;
        _klM.copy(keloGroup.matrixWorld).invert().multiply(E.M);
        G.R.copy(E.R).applyMatrix4(_klM); _klA.copy(E.A).transformDirection(_klM);
        G.q.setFromRotationMatrix(_klM).multiply(E.q); G.d = E.d; sep = E.sep; inward = E.rail || 0;   // (a surfboard: his palms on its rail toward him)
      } else if (st === 'swing') {
        // near the end of the handle, as the clip swings it
        const cv = keloClipValue;
        _klQ.setFromEuler(_klE.set(-0.2 + cv('tool'), cv('toolY'), cv('toolZ')));
        _klA.set(0, 1, 0).applyQuaternion(_klQ);
        G.d = len - 0.25; sep = -0.24;
        keloPalmLocal(keloRightHand, G.R); G.R.x = -0.06 * B;   // (in front of him, where both his hands reach it)
        // (a pickaxe bites a few centimetres into the ground, a little further from his belly)
        if (pick) { const low = smoothstep((-_klA.y - 0.25) / 0.3); G.R.y -= 0.1 * B * low; G.R.z += (0.54 * B - G.R.z) * low; G.R.x += 0.07 * B * low; sep += 0.09 * low; }   // (his fists together, as far out as his arms go)
        // (raised, it goes up in front of his face, not back through his head)
        const up = smoothstep((G.R.y / B - 1.25) / 0.45);
        const raise = smoothstep((_klA.y + 0.1) / 0.4);   // (only while its head is up: the strike goes through level)
        // (and no higher or further than both his short arms go: past that they pull it back into his face)
        const shZ = keloGroup.worldToLocal(keloRightArm.getWorldPosition(_klT)).z;   // (his shoulder goes back as he winds up)
        G.R.z += (Math.min(0.63 * B, shZ + 0.6 * B) - G.R.z) * up; G.R.x += 0.08 * B * up; G.R.y = Math.min(G.R.y, 1.88 * B);
        if (up > 0) {
          _klW.copy(_klA);
          _klW.z += Math.max(0, 0.3 - _klA.z) * up; _klW.y += Math.max(0, 0.8 - _klA.y) * up * raise; _klW.x -= Math.max(0, _klA.x - 0.35) * up;
          _klW.normalize(); _klQ.premultiply(_klQ2.setFromUnitVectors(_klA, _klW)); _klA.copy(_klW);
        }
        // (its head never swings past his middle to the other side: his other hand, lower down, would cross under this one)
        if (_klA.x < 0.02 + 0.25 * up) { _klW.copy(_klA); _klW.x = 0.02 + 0.25 * up; _klW.normalize(); _klQ.premultiply(_klQ2.setFromUnitVectors(_klA, _klW)); _klA.copy(_klW); }
        // (a pickaxe comes down in front of him, not out to his side, and no further than its point goes into the ground)
        if (pick) {
          const deep = Math.max(-1, Math.min(1, (G.R.y - G.ground + 0.08 * B) / Math.hypot(G.d, hw)));
          _klA.y = Math.max(_klA.y, -Math.sin(Math.max(0, Math.asin(deep) - Math.atan2(hw, G.d))));
          _klA.x = 0.2 * Math.sqrt(1 - Math.min(1, _klA.y * _klA.y)); _klA.z = Math.sqrt(Math.max(0, 1 - _klA.y * _klA.y - _klA.x * _klA.x));
          if (_klA.y < 0) G.tipY = G.R.y + _klA.y * G.d;
        }
        // (its point or its edge leads, down the way it swings, never the flat of it)
        keloLongTurn(_klA, _klN.set(S.edge > 0 ? -1 : 1, 0, 0), S, G.q);
      } else if (st === 'jack') {
        const jit = keloClipValue('tool') * 0.05;
        _klA.set(0, -1, 0.09 + jit).normalize();
        keloLongTurn(_klA, _klN.set(0, -0.1, -1), S, G.q);
        G.d = len * 0.95;
        G.R.set(0, 0, 0.56 * B).addScaledVector(_klA, -G.d); G.R.y += G.ground;
      } else if (st !== 'carry') {
        const k = keloLongKeys(st, st === 'rake' ? keloClip.cur.t / keloClip.cur.clip.d * 2.8 : keloClip.cur.t);
        G.d = Math.min(len * 0.94, 2.6 * B) - k[6] * B;
        G.R.set(k[1] * B, k[2] * B, k[3] * B);
        if (kind === 'sweep') { k[4] = Math.min(0.12, k[4] + keloBody.rotation.y); G.R.applyAxisAngle(_klT.set(0, 1, 0), keloBody.rotation.y); }   // (round with his shoulders)
        // (its teeth or the back of its blade are what touches the ground, not the end of the handle)
        G.tipY = k[0] * B + G.ground;
        const tip = G.tipY;
        let c = 0, s = 0.7;
        for (let i = 0; i < 2; i++) { G.tipY = tip + S.under * sc * s; c = Math.max(-0.2, Math.min(0.98, (G.R.y - G.tipY) / G.d)); s = Math.sqrt(1 - c * c); }
        _klA.set(s * Math.sin(k[4]), -c, s * Math.cos(k[4]));
        _klN.set(0, s, 0).addScaledVector(_klT.set(Math.sin(k[4]), 0, Math.cos(k[4])), c);   // (its top faces up and away from him)
        _klN.applyQuaternion(_klQ.setFromAxisAngle(_klA, k[5]));
        keloLongTurn(_klA, _klN, S, G.q);
      } else if (kind === 'jack') {
        // (its chisel swung out ahead of his feet, its hose away from him)
        _klA.set(0, -1, 0.62 + Math.max(0, G.ground)).normalize();
        G.d = len * 0.95; G.R.set(0, 1.62 * B, 0.56 * B);
        keloLongTurn(_klA, _klN.set(0, 0, -1), S, G.q);
      } else if (arm) {
        const C = KELO_ARM_CARRY, w = S.wide * sc;
        _klA.set(0, -C.nose, -1).normalize(); sep = 0.3; G.ribs = G.obj === obj && !first && G.was !== null && G.ribs ? dampTo(G.ribs, keloLongRibs(), 3, dt) : keloLongRibs(); inward = keloLongPalmAt(G.ribs); G.d = len * 0.48; G.inside = 0;
        G.R.set(G.ribs + C.gap + 0.35 * Math.max(0, G.ribs - 0.3) + S.thick * sc / 2, KELO_SHOULDER.y - C.rail - w / 2 - inward, 0.04);
        keloLongTurn(_klA, _klN.set(-1, 0, 0), S, G.q);   // (turned as before him: only its nose goes over)
      } else if (atSide) {
        const C = KELO_SIDE_CARRY; G.ribs = G.obj === obj && !first && G.ribs ? dampTo(G.ribs, keloLongRibs(), 3, dt) : keloLongRibs();
        _klA.set(0, 0, 1); sep = -0.3; G.inside = 0; G.d = len * 0.54; inward = S.wideAt(G.d / sc) * sc / 2 - C.on;
        G.R.set(G.ribs + C.gap + S.thick * sc / 2, C.y * B, C.z);
        keloLongTurn(_klA, _klN.set(-1, 0, 0), S, G.q);
      } else if (kind === 'bar') {
        // two fists on it in front of him, its low end by his leg, its top leaning out ahead: as slim as he is, and as far
        // over as it takes to go under a door's head
        // (a surfboard, wide as he is, stays ahead of his chest all the way down: upright, a palm on either face; indoors its nose out
        // ahead, under a door's head, and he holds it near its tail)
        const board = S.wide * sc > 0.6, side = board ? 0.03 : 0.22;
        if (board) keloLongRibs();   // (looked at in good time, before it goes under his arm)
        if (board) G.inside = dampTo(G.obj === obj && !first ? G.inside : keloLongUnderRoof(obj) ? 1 : 0, keloLongUnderRoof(obj) ? 1 : 0, 3, dt);
        const c = board ? 0.985 - 0.59 * G.inside : Math.max(0.3, Math.min(0.96, (KELO_LONG_TOP - Math.max(0, G.ground)) / len)), s = Math.sqrt(Math.max(0, 1 - c * c - side * side));
        // (longer than he is tall it slopes back past him: beside him then, along his right side, never through his hips, BUG-746; a rolled rug stays between his palms before him)
        const past = board || S.thick * sc > 0.2 ? 0 : smoothstep((0.46 - (0.51 * B - s / c * 0.62 * B)) / 0.16), beside = past ? keloLongRibs() + 0.07 + S.thick * sc / 2 : 0;
        _klA.set(-side * (1 - 0.9 * past), -c, -s * (board ? G.inside : 1)).normalize();
        sep = 0.3;
        G.R.set(-0.09 * B - Math.max(0, beside - 0.09 * B) * past, 1.55 * B, 0.51 * B);
        G.d = Math.max(0.35, Math.min(len * 0.7, (G.R.y - (board ? (obj.userData.roomAbove ? 0.44 : 0.3) : 0.12) - Math.max(0, G.ground)) / -_klA.y));
        if (board) { G.d += (0.3 - G.d) * G.inside; G.R.y -= 0.15 * B * G.inside; G.R.z += 0.06 * B * G.inside; }
        keloLongTurn(_klA, _klN.set(board ? -1 : 1, 0, 0), S, G.q);   // (a plank on edge: its flat side along his leg. A surfboard's deck to his other side: so it only tips over sideways to lie before him with its deck up, never round through him)
        inward = Math.max(0, (board ? S.wideAt((G.d + sep / 2) / sc) : S.wide) * sc / 2 - (board ? 0.17 - 0.13 * G.inside : 0.17) * B);   // (a wide board: nearer the edge toward him, so that edge is clear of his chest)
        if (board) { const more = Math.max(0, keloLongFront().z - 0.36) * (1 - G.inside); G.R.z += Math.min(0.2, more); inward = -inward - Math.max(0, Math.min(0.13, more - 0.2)); }   // (further out before a snout or a chest of ice)
      } else {
        // slanted across his front, low on his left: narrow enough for a doorway. A shovel's or an axe's head is down; a
        // rake's or another wide one, and a rod, is up, clear of the snow and his shins
        const x = 0.06 * B, y = (kind === 'axe' ? (wide ? 1.58 : 1.55) : 1.6) * B, deep = S.under * sc;
        const sideways = kind === 'axe' && !keloLongIndoors();   // (in snow; indoors there are doors)
        const low = headUp ? Math.max(1.2, Math.min(1.5, len / B - 1.6)) : 1.42;   // (of his grip above its low end; its top stays under a door's head, 2.1 m)
        G.d = Math.min(len * (kind === 'axe' ? 0.97 : 0.93), sideways ? 9 : Math.max(0.3, low * B - Math.max(0, G.ground)));   // (deep snow or a step ahead: his hands go down the handle)
        const fits = (room, arm) => Math.asin(Math.max(0, Math.min(1, room / Math.max(0.01, arm))));
        let lean = Math.max(0.03, Math.min(0.36, fits(KELO_LONG_DOOR + x - (headUp ? 0 : wide ? 0.3 : hw), G.d), fits(KELO_LONG_DOOR - x - (headUp ? deep : 0), len - G.d)));
        // (a pickaxe or axe is too short for that, its handle would come up into his face: its head goes out to the side and up instead)
        if (sideways && G.ground > 0.05) lean = Math.max(lean, Math.acos(Math.max(0.1, Math.cos(lean) - 1.1 * (G.ground - 0.05) / G.d)));
        _klA.set(-Math.sin(lean), -Math.cos(lean), headUp ? 0.2 : wide ? 0.36 : kind === 'axe' ? 0.3 : kind === 'skis' ? -0.09 : 0.12 - 0.4 * Math.max(0, Math.min(0.6, G.ground))).normalize();   // (held short, what sticks up leans away from his face)
        G.R.set(x, y, 0.6 * B);
        // (indoors its top stays under the lamps and rails at 2 m, BUG-123: his hands come down a little, never to a jump)
        G.inside = dampTo(G.obj === obj && !first ? G.inside : keloLongIndoors() ? 1 : 0, keloLongIndoors() ? 1 : 0, 5, dt);
        if (headUp && G.inside > 0.001) G.R.y -= G.inside * Math.max(0, Math.min(G.R.y + _klA.y * G.d - G.ground - 0.04, G.R.y - _klA.y * (len - G.d) - KELO_LONG_TOP));
        if (headUp) { G.d = len - G.d; _klA.negate(); sep = -sep; _klN.set(-1, 0, 0); }   // (its width along his way, its teeth away from him)
        else if (wide) _klN.set(Math.cos(lean), -Math.sin(lean), -0.35 * Math.cos(lean));   // (a pickaxe: along his way too, the point behind turned out from his legs)
        else _klN.set(0, 0, 1);
        keloLongTurn(_klA, _klN, S, G.q);
      }
      G.L.copy(G.R).addScaledVector(_klA, sep); G.sep = sep;
      if (kind === 'jack') { G.sep = 0.6 * sc; _klT.set(-0.3 * sc, 0, 0).applyQuaternion(G.q); G.L.copy(G.R).sub(_klT); G.R.add(_klT); }
      // something thick (a pair of skis) is held between his palms, not through them
      // (so is a rolled rug or a surfboard; from the ground, where he takes it by its edge, his palms come round it in time)
      const ease = (was, to) => (!Number.isFinite(was) ? to : dampTo(was, to, 5, dt)), fat = kind === 'bar' && !atSide && S.thick * sc > 0.1 && st !== 'lie' ? S.thick * sc / 2 - 0.01 : 0;
      const board = keloLongFlat(obj) && !atSide, go = (was, to, v) => (!Number.isFinite(was) ? to : was + Math.max(-v * dt, Math.min(v * dt, to - was)));
      // (a surfboard: from its rail his palms part first, then come in over its two faces; and out to the rail before they meet: never through it)
      const face = board ? -1 : 1, rail = board ? S.wideAt(Math.max(0, G.d + sep / 2) / sc) * sc / 2 : 0, flat = board && Math.abs(G.inward) < rail - 0.005 || board && fat ? S.thick * sc / 2 + KELO_PALM_HALF + 0.012 + (G.was === 'lie' && G.fade < 1 ? 0.03 : 0) + keloLongCuff() * keloLongCuffed(arm, G) : fat;
      const half = board ? go(G.half, flat, 0.9) : kind === 'skis' ? Math.max(0, S.thick * sc / 2 - 0.01) : kind === 'bar' ? ease(G.half, fat) : 0;
      if (half > 0.03) {
        if (kind === 'skis') keloLongTurn(_klA, _klN.set(1, 0, 0), S, G.q);
        else _klN.set(0, 0, 1).applyQuaternion(_klQ.copy(S.toFrame).invert()).applyQuaternion(G.q);
        G.R.addScaledVector(_klN, half * face); G.L.addScaledVector(_klN, -half * face - (board ? 0.035 * face : 0));   // (his left comes to a surfboard at a slant: its fingertips are on the face, not in it)
      }
      G.bow = board ? S.bowAt(G.d / sc) * sc : atSide ? keloLongRailUp(obj, S, G.d) : 0;
      if (board) G.L.addScaledVector(_klN.set(0, 0, 1).applyQuaternion(_klQ.copy(S.toFrame).invert()).applyQuaternion(G.q), S.bowAt((G.d + sep) / sc) * sc - G.bow);
      G.half = half; G.face = face; G.inward = board ? (st !== 'lie' && Math.abs(G.inward) > rail - 0.005 && (half < flat - 0.01 || G.was === 'lie' && G.fade < 0.72) ? G.inward : go(G.inward, inward, 1.1)) : ease(G.inward, inward);
      G.fade = Math.min(1, G.fade + dt / G.fadeS);
      if (G.fade < 1) {
        const k = smoothstep(G.fade), R1 = _klR1.copy(G.R), q1 = _klQ4.copy(G.q), d1 = G.d;
        const tuck = now === 'arm' || G.was === 'arm' || atSide || G.was === 'side', into = arm || atSide;   // (out to his side while it stands, over beside him, then back into his armpit; and the other way round)
        const part = (a, b) => smoothstep((G.fade - a) / (b - a)), kx = !tuck ? k : into ? part(0, 0.4) : part(0.62, 1), ky = !tuck ? k : into ? part(0.36, 0.82) : part(0.18, 0.64), kz = !tuck ? k : into ? part(0.7, 1) : part(0, 0.38);
        G.R.lerpVectors(G.R0, G.R, k);
        G.L.lerpVectors(G.L0, G.L, k);
        if (tuck) G.R.set(G.R0.x + (R1.x - G.R0.x) * kx, G.R0.y + (R1.y - G.R0.y) * ky, G.R0.z + (R1.z - G.R0.z) * kz);
        if (atSide || G.was === 'side') G.R.x += 0.17 * Math.sin(Math.PI * ky);   // (its foot swings by outside his legs)
        const clear = tuck ? 0 : (st === 'lie' ? 0.05 : 0.14) * B * Math.sin(Math.PI * k); G.R.z += clear; G.L.z += clear;   // (out in front, past his helmet)
        // (its head goes the shortest way round, and it rolls about its own handle on the way: turned as one, a rod swung out to his side)
        _klW.copy(G.A0); _klQ.setFromUnitVectors(_klW, _klA);
        _klQ2.copy(_klQ).multiply(G.q0).invert().premultiply(G.q);              // what is left: a roll about its new line...
        _klQ2.multiply(_klQ).premultiply(_klQ3.copy(_klQ).invert());            // ...the same about its old one
        G.q.copy(G.q0).premultiply(_klQ3.identity().slerp(_klQ2, ky)).premultiply(_klQ2.identity().slerp(_klQ, ky));
        G.d = G.d0 + (G.d - G.d0) * ky;
        // (his hands go up a handle that still slants back at him: its top passes beside his helmet, not through it)
        if (st !== 'lie' && G.was !== 'lie' && G.state !== 'up' && !tuck && !Number.isFinite(G.over)) G.q.premultiply(_klQ.setFromAxisAngle(_klW.set(0, 1, 0), -0.8 * Math.sin(Math.PI * k)));
        if (st === 'lie' || Number.isFinite(G.over)) {
          // (neither end goes into the ground on the way down, or into the belt it stood on as he lifts it off)
          const floor = st !== 'lie' ? G.over + 0.1 * Math.min(1, k * 6) - 1.5 * smoothstep((k - 0.4) / 0.6) : _klT.set(0, G.lie.y, 0).applyMatrix4(_klM.copy(keloGroup.matrixWorld).invert().multiply(G.lie.M)).y, grip = keloLongPoint(obj, G.d, _klPl).applyQuaternion(G.q).y;
          // (its head as wide and as deep as it is, whichever way it is turned)
          const turn = _klM.makeRotationFromQuaternion(_klQ.copy(S.toFrame).invert().premultiply(G.q)).elements, head = Math.abs(turn[1]) * S.headW * sc / 2 + Math.max(0, turn[9]) * S.under * sc;
          const low = Math.min(keloLongPoint(obj, 0, _klP).applyQuaternion(G.q).y - head, keloLongPoint(obj, len, _klP).applyQuaternion(G.q).y) - grip + G.R.y - S.thick * sc / 2 - floor;
          if (low < 0) { G.R.y -= low; G.L.y -= low; }
        } else if (G.was !== 'lie' && !tuck) {
          // (from work to carrying and back his hands slide along the handle in time, so its head doesn't go into the ground
          // on the way, BUG-136: no deeper than it was, or than it is going to be)
          const y0 = keloLongLow(obj, S, G.R0, G.q0, G.d0), y1 = keloLongLow(obj, S, R1, q1, d1), g = G.ground;
          const low = keloLongLow(obj, S, G.R, G.q, G.d) - (Math.min(g, y0) + (Math.min(g, y1) - Math.min(g, y0)) * k);
          if (low < 0) {
            const ay = keloLongPoint(obj, 0, _klT).sub(keloLongPoint(obj, 1, _klW)).normalize().applyQuaternion(G.q).y;
            const d = Math.abs(ay) > 0.2 ? Math.max(0.3, Math.min(len - 0.1, G.d - low / ay)) : G.d, up = Math.max(0, -low - (d - G.d) * ay);
            G.d = d; G.R.y += up; G.L.y += up;
          }
        }
      } else G.over = NaN;
      // (a surfboard, wide as he is, turned over before him: as far out as it takes to pass his knees, chest and helmet as they are now)
      if (board) {
        const turning = G.fade < 1 && !arm && G.was !== 'arm' && (st === 'lie' || G.was === 'lie'), room = turning ? keloLongRoom(obj, S, half) * (st === 'lie' ? 1 - smoothstep((G.fade - 0.75) / 0.25) : 1) : 0;
        G.out = first || !Number.isFinite(G.out) ? 0 : room > G.out ? Math.min(room, G.out + 3.2 * dt) : Math.max(room, G.out - 1.4 * dt);
        G.R.z += G.out; G.L.z += G.out;
      }
      // (his elbow out round it, js/kelo-ik.js; his other hand lets go of it as it goes to his side, and is back on it as it stands before him)
      G.arm = arm ? Math.min(1, G.fade * 3) : G.was === 'arm' && G.fade < 1 ? 1 - smoothstep((G.fade - 0.6) / 0.4) : 0;
      G.oneHand = arm || atSide && (G.fade > 0.3 || Math.abs(G.A0.y) > 0.7) || st === 'lie' && obj.userData.bySide && Math.abs(G.A.y) > 0.7 || (G.was === 'arm' || G.was === 'side') && G.fade < 0.7;
      G.A.copy(keloLongPoint(obj, 0, _klT)).sub(keloLongPoint(obj, 1, _klW)).normalize().applyQuaternion(G.q);
      // the drawn ground under its head, next to the ground he stands on (he sinks into snow, the drawn ground doesn't)
      if (arm || atSide) G.ground = dampTo(G.ground, 0, 8, dt);
      else if (st !== 'swing' || pick) {
        keloLongPoint(obj, headUp ? len : 0, _klP).applyQuaternion(G.q);
        _klP.add(G.R).sub(keloLongPoint(obj, G.d, _klPl).applyQuaternion(G.q));
        keloGroup.localToWorld(_klP);
        const gap = keloLongFloorAt(_klP.x, _klP.z, y0) - y0;
        // (lifted over something quickly, and let down again slowly once he is past it)
        const g0 = G.ground, most = KELO_LONG_LIFT * dt;   // (never up in one or two frames: that is a jump)
        G.ground = Math.max(-0.7, Math.min(KELO_LONG_OVER, first ? gap : Math.max(g0 - most, Math.min(g0 + most, dampTo(g0, gap, keloLongIndoors() ? (gap > g0 ? 20 : 2.5) : 12, dt)))));
      } else G.ground = dampTo(G.ground, 0, 8, dt);
      return true;
    }
// How far a ladder's rails lie off the line through its middle, toward its steps (its bag and its shut leg make it thicker on either side): its own part says where
function keloLongRailUp(obj, S, d) {
      if (S.railUp === undefined) { const n = obj.getObjectByName('ladder'); if (!n) return 0; obj.updateMatrixWorld(true); const p = obj.worldToLocal(n.getWorldPosition(new THREE.Vector3())); S.railUp = p.sub(S.pt(d / obj.scale.x)).applyQuaternion(S.toFrame).z; }
      return S.railUp * obj.scale.x;
    }
// The rail his one fist is shut round, the way it runs in the world, or null (js/kelo-ik.js)
const _klRailAx = new THREE.Vector3();
function keloLongFist() { const G = keloLong; return G.obj && G.state === 'side' && G.fade > 0.5 ? _klRailAx.copy(G.A).transformDirection(keloGroup.matrixWorld) : null; }
// How far out ahead a wide board must go from where it is just now to be clear of him: his feet, knees, hips, chest and helmet as balls, the board a slab
const _klBalls = [[() => keloHead, 0.3, 0.37], [() => keloLeftKnee, 0, 0.14], [() => keloRightKnee, 0, 0.14], [() => keloLeftKnee, -0.22, 0.14], [() => keloRightKnee, -0.22, 0.14], [() => keloLeftFoot, 0, 0.15], [() => keloRightFoot, 0, 0.15], [() => keloBody, 0.05, 0.2], [() => keloBody, 0.5, 0.24], [() => keloLeftArm, 0, 0.12], [() => keloRightArm, 0, 0.12]];
function keloLongRoom(obj, S, half) {
      const G = keloLong, sc = obj.scale.x, len = S.len * sc, F = _klQ.copy(S.toFrame).invert().premultiply(G.q), W = _klT.set(1, 0, 0).applyQuaternion(F), N = _klN.set(0, 0, 1).applyQuaternion(F), t = S.thick * sc / 2;
      const c = _klP.copy(G.R).addScaledVector(W, G.inward || 0).addScaledVector(N, -half * (G.face || 1) - (G.bow || 0)), inv = _klM.copy(keloGroup.matrixWorld).invert(); let out = 0;
      for (const [of, up, r0] of _klBalls) {
        const r = up === 0.3 ? keloLongFront().r : r0;
        const p = of().localToWorld(_klPl.set(0, up, 0)).applyMatrix4(inv).sub(c);
        const a = p.dot(G.A), w = p.dot(W), n = p.dot(N), along = -a + G.d, side = S.wideAt(Math.max(0, Math.min(len, along)) / sc) * sc / 2;   // (along: from its head)
        for (; out < 0.6; out += 0.02) {
          const da = Math.max(0, -(along + G.A.z * out), along + G.A.z * out - len), dw = Math.max(0, Math.abs(w - W.z * out) - side), dn = Math.max(0, Math.abs(n - N.z * out) - t);
          if (da * da + dw * dw + dn * dn > r * r) break;
        }
      }
      return out;
    }
// How low it reaches, in his own frame, with his right hand at R, turned by q, d units from its head: its head as wide and
// as deep as it is, whichever way it is turned
function keloLongLow(obj, S, R, q, d) {
      const sc = obj.scale.x, m = _klM.makeRotationFromQuaternion(_klQ3.copy(S.toFrame).invert().premultiply(q)).elements;
      const head = Math.abs(m[1]) * S.headW * sc / 2 + Math.max(0, m[9]) * S.under * sc;
      const y = R.y;
      return y - keloLongPoint(obj, d, _klPl).applyQuaternion(q).y - S.thick * sc / 2
        + Math.min(keloLongPoint(obj, 0, _klP).applyQuaternion(q).y - head, keloLongPoint(obj, S.len * sc, _klP).applyQuaternion(q).y);
    }
// Laid down flat across in front of him, `ahead` units off, on ground `y` above the floor he stands on: how it lies
// there and where he has hold of it, all in his own frame. Its head is on the side he carries it on, so his hands
// never cross. Its teeth or the back of its blade are down, and the end of the handle rests on the ground too.
function keloLongLie(obj, ahead, y) {
      const S = keloLongShape(obj), kind = keloLongKind(obj);
      if (!S || kind === 'skis' || kind === 'jack') return null;
      const sc = obj.scale.x, len = S.len * sc, wide = S.headW * sc / 2 > KELO_LONG_WIDE, up = kind === 'rod' || wide && len > 2 && kind !== 'axe', side = up ? 1 : -1;
      const A = new THREE.Vector3(side, 0, 0), q = new THREE.Quaternion(), thick = S.thick * sc / 2, tilt = kind === 'axe' || kind === 'rod' ? 0 : Math.atan2(Math.max(0, S.under * sc - thick), len);
      A.set(side * Math.cos(tilt), Math.sin(tilt), 0);
      keloLongTurn(A, new THREE.Vector3(0, obj.userData.bySide ? -1 : 1, 0), S, q);   // (a ladder on its steps: its rail by him is the upper one at his side)
      keloGroup.updateMatrixWorld(true);
      const L = { A, q, y, M: keloGroup.matrixWorld.clone(), d: len / 2 - side * 0.15, sep: -side * 0.3, R: new THREE.Vector3(0.15, 0, ahead) };
      // (its lowest point on the ground)
      const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), parent = obj.parent, box = new THREE.Box3();
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.quaternion.copy(q); obj.updateMatrixWorld(true);
      box.setFromObject(obj, true);
      obj.position.copy(p0); obj.quaternion.copy(q0);
      if (parent) parent.add(obj);
      const grip = keloLongPoint(obj, L.d, new THREE.Vector3()).applyQuaternion(q);
      L.R.y = y + grip.y - box.min.y;
      L.at = L.R.clone().sub(grip);                 // where its own middle point goes
      keloLongRail(obj, S, L);
      return L;
    }
// The same for one that lies there already, in front of him: null when it lies the wrong way round for his hands
function keloLongLies(obj) {
      const S = keloLongShape(obj), kind = keloLongKind(obj);
      if (!S || kind === 'skis' || kind === 'jack') return null;
      keloGroup.updateMatrixWorld(true); obj.updateMatrixWorld(true);
      const sc = obj.scale.x, len = S.len * sc, wide = S.headW * sc / 2 > KELO_LONG_WIDE, side = kind === 'rod' || wide && len > 2 && kind !== 'axe' ? 1 : -1;
      const at = d => keloGroup.worldToLocal(obj.localToWorld(S.pt(d / sc).clone())), a = at(0), b = at(len), A = a.clone().sub(b).normalize();
      if (A.x * side < 0.7) return null;
      const d = Math.max(0.35, Math.min(len - 0.35, a.x / A.x)) - side * 0.15;
      return keloLongRail(obj, S, { A, d, sep: -side * 0.3, R: at(d), q: keloGroup.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(obj.getWorldQuaternion(new THREE.Quaternion())) });
    }
// A surfboard: long, and wide as he is
function keloLongFlat(obj) { if (keloLongKind(obj) !== 'bar') return false; const S = keloLongShape(obj); return Boolean(S) && S.wide * obj.scale.x > 0.6; }
// Something wide and flat, a surfboard, is taken by its rail that is nearer him, not by its middle: L.rail, how far from its middle that is
function keloLongRail(obj, S, L) {
      const sc = obj.scale.x; if (!keloLongFlat(obj)) return L;
      _klW.set(1, 0, 0).applyQuaternion(_klQ.copy(S.toFrame).invert().premultiply(L.q));
      L.rail = obj.userData.bySide && _klW.z > -0.1 ? S.wideAt(L.d / sc) * sc / 2 - KELO_SIDE_CARRY.on : (S.wideAt((L.d + L.sep / 2) / sc) * sc / 2 + KELO_PALM_HALF) * Math.sign(Math.abs(_klW.z) < 0.35 && Math.abs(L.R.x) > 0.2 ? L.R.x * _klW.x : _klW.z);   // (a ladder: his fist round the rail itself, standing the one on that hand's side. A board whose flat is to him, its middle to one side of him: the rail that is before him, not the far one)
      L.R.addScaledVector(_klW, -L.rail);
      return L;
    }
// Stood upright the way he carries it (a rake's head up, a shovel's down), so it is not turned end over end as he takes
// it off a belt or puts it on one: its turn in his own frame, how far its lowest
// point is under its origin, and how far to the side of its origin its handle runs (x, z).
function keloLongUpright(obj) {
      const S = keloLongShape(obj), kind = keloLongKind(obj);
      if (!S || kind === 'skis' || kind === 'jack') return null;
      return keloLongStood(obj, S, keloLongHeadUp(obj));
    }
// Which way up he carries it: true with its head up (a rod, a wide rake)
function keloLongHeadUp(obj) {
      const S = keloLongShape(obj), kind = keloLongKind(obj);
      return Boolean(obj.userData.bySide) || kind === 'rod' || S.headW * obj.scale.x / 2 > KELO_LONG_WIDE && S.len * obj.scale.x > 2 && kind !== 'axe';
    }
// (as: or turned so, in his own frame)
function keloLongStood(obj, S, up, as) {
      const q = as ? as.clone() : keloLongTurn(new THREE.Vector3(0, up ? 1 : -1, 0), obj.userData.bySide ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(up ? -1 : 0, 0, up ? 0 : 1), S,   /* (a ladder: its steps to him) */ new THREE.Quaternion());
      const p0 = obj.position.clone(), q0 = obj.quaternion.clone(), parent = obj.parent;
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.quaternion.copy(q); obj.updateMatrixWorld(true);
      const bottom = new THREE.Box3().setFromObject(obj, true).min.y, mid = S.pt(S.len / 2).clone().multiplyScalar(obj.scale.x).applyQuaternion(q);
      obj.position.copy(p0); obj.quaternion.copy(q0);
      if (parent) parent.add(obj);
      return { q, bottom, x: mid.x, z: mid.z };
    }
// Where he takes one that stands there: his right hand at chest height on its handle, his left a little lower
function keloLongStands(obj) {
      const S = keloLongShape(obj);
      if (!S) return null;
      keloGroup.updateMatrixWorld(true); obj.updateMatrixWorld(true);
      const sc = obj.scale.x, len = S.len * sc, at = d => keloGroup.worldToLocal(obj.localToWorld(S.pt(d / sc).clone())), a = at(0), b = at(len), A = a.clone().sub(b).normalize();
      if (Math.abs(A.y) < 0.8) return null;
      const d = Math.max(0.3, Math.min(len - 0.12, (a.y - 1.45) / A.y));
      return keloLongRail(obj, S, { A, d, sep: -Math.sign(A.y) * KELO_LONG_SEP, R: at(d), q: keloGroup.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(obj.getWorldQuaternion(new THREE.Quaternion())) });
    }
// His fists closed on it where it lies: from here on it goes with them
function keloLongTaken(obj, L) {
      const G = keloLong;
      G.obj = obj; G.state = 'lie'; G.lie = null; G.fade = 1; G.ground = 0; G.y0 = 1e9; G.half = 0; G.inward = L.rail || 0;
      G.R.copy(L.R); G.L.copy(L.R).addScaledVector(L.A, L.sep); G.A.copy(L.A); G.q.copy(L.q); G.d = L.d; G.sep = L.sep;
      const foot = Math.abs(L.A.y) > 0.8 ? L.R.y - (L.A.y < 0 ? L.d : keloLongShape(obj).len * obj.scale.x - L.d) : 0;
      G.over = foot > 0.3 ? foot : NaN;             // (stood on a belt or a table: up off it first)
    }
// The middle of the handle `d` units from its head, scaled as it is held
function keloLongPoint(obj, d, out) { return out.copy(keloLongShape(obj).pt(d / obj.scale.x)).multiplyScalar(obj.scale.x); }

function keloLongHeld() {
      const D = typeof keloHand !== 'undefined' && keloHand.down;   // (still in his fists while he lays it down)
      const obj = D && D.long ? D.obj : typeof carriedObject !== 'undefined' ? carriedObject : null;
      return obj && obj.parent === keloGroup && keloLeftHand && keloRightHand && keloLongKind(obj) ? obj : null;
    }

// His hands' targets for js/kelo-ik.js (through keloHandoffReach), or null when he holds nothing long
function keloLongReach() {
      const obj = keloLongHeld(), G = keloLong;
      if (!obj || state.riding || obj.userData.longAway || (typeof keloReachTargets === 'function' && !state.isWalking && keloReachTargets())) { G.hasGm = false; return null; }
      keloGroup.updateMatrixWorld(true);
      if (!keloLongPose(obj, keloAnim.dt || 0)) return null;
      keloLongWade(obj, keloAnim.dt || 0);
      G.fresh = true;
      // (the grips move with him: what is left of the way to them is eased in his own frame, not in the world behind him)
      const K = keloIK;
      if (G.hasGm) {
        _klM.copy(G.gm).invert().premultiply(keloGroup.matrixWorld);
        if (K.hasReachL) K.reachPosL.applyMatrix4(_klM);
        if (K.hasReachR) K.reachPosR.applyMatrix4(_klM);
      }
      G.gm.copy(keloGroup.matrixWorld); G.hasGm = true;
      G.reach.l = keloGroup.localToWorld(_klLw.copy(G.L));
      G.reach.r = keloGroup.localToWorld(_klRw.copy(G.R));
      // (a fast swing: his hands keep up with it, else the two grips trail by different amounts and his forearms meet)
      if (G.state === 'swing') { if (K.hasReachL) K.reachPosL.lerp(G.reach.l, 0.6); if (K.hasReachR) K.reachPosR.lerp(G.reach.r, 0.6); }
      if (G.oneHand) G.reach.l = null;
      G.reach.w = 1;
      return G.reach;
    }

// Sets it on his palms. False when it isn't one of these (keloHoldInHands then holds it its own way).
function keloLongHold(riding) {
      const obj = keloLongHeld(), G = keloLong;
      if (!obj) { G.obj = null; G.fixOf = null; G.arm = 0; return false; }
      // Getting on anything he puts it away: it shrinks into his hands as everything he pockets does (js/kelo-handoff.js),
      // and is back in them once he is off (at full length it would go through the cab, the bars and the road)
      const u = obj.userData, away = u.longAway || 0, now = Math.max(0, Math.min(1, away + (riding && state.riding ? 1 : -1) * (keloAnim.dt || 0) / 0.3));
      if (now !== away || now === 1) {
        if (!away) u.longFull = obj.scale.x;
        u.longAway = now; obj.visible = now < 1;
        obj.scale.setScalar(u.longFull * Math.max(0.001, (1 - now) * (1 - now)));
        if (now) { G.hasGm = false; G.fresh = false; return true; }
      }
      if (riding) return false;
      if (!G.fresh && !keloLongPose(obj, keloAnim.dt || 0)) return false;
      const reached = G.fresh;
      G.fresh = false;
      keloGroup.updateMatrixWorld(true);
      keloPalmLocal(keloRightHand, _klP);
      // (on the water it lies where the water has it, his palm on it)
      const wet = reached && G.wade.on ? smoothstep(G.wade.w / 0.35) : 0;
      if (wet >= 1) { obj.quaternion.copy(G.wade.q); obj.position.copy(G.wade.P); G.fixOf = null; return true; }
      keloPalmLocal(keloLeftHand, _klPl);
      const w = reached && !G.oneHand ? Math.min(keloIK.reachWL, keloIK.reachWR) : 0;
      obj.quaternion.copy(G.q);
      if (w > 0.5) {
        // Its head stays where the work is (a shovel's on the ground) as long as his left palm is within a
        // centimetre or so of the handle; past that it lies along the line his two palms really make
        _klA.copy(G.L).sub(G.R).normalize(); _klN.copy(_klPl).sub(_klP).normalize();
        if (G.sep < 0) { _klA.negate(); _klN.negate(); }
        if (Number.isFinite(G.tipY)) {
          const c = Math.max(-1, Math.min(1, (_klP.y - G.tipY) / G.d)), h = Math.hypot(_klA.x, _klA.z);
          if (h > 0.05) { const s = Math.sqrt(1 - c * c); _klW.set(_klA.x / h * s, -c, _klA.z / h * s); obj.quaternion.premultiply(_klQ.setFromUnitVectors(_klA, _klW)); _klA.copy(_klW); }
        }
        // (carried with its far end up over him, a few centimetres at his fists would swing that end about: his left hand gives)
        const off = _klA.angleTo(_klN), free = Math.asin(Math.min(1, (Number.isFinite(G.over) ? 0.2 : G.state === 'lie' || G.state === 'up' || G.state === 'swing' && Number.isFinite(G.tipY) ? 0.09 : 0.032) / Math.abs(G.sep)));
        if (off > free) {
          _klQ.setFromUnitVectors(_klA, _klN);
          obj.quaternion.premultiply(_klQ2.identity().slerp(_klQ, (1 - free / off) * smoothstep((w - 0.5) * 2)));
        }
      }
      // (what his palms make of its line never whips it about: as he sets off or stops his fists are close together
      // for a moment, and a centimetre there turned the whole handle by up to a radian from one frame to the next)
      _klQ.copy(G.q).invert().premultiply(obj.quaternion);
      if (G.fixOf === obj) {
        const turn = G.fix.angleTo(_klQ), most = (G.state === 'swing' ? 14 : KELO_LONG_FIX) * Math.min(0.1, keloAnim.dt || 0);
        if (turn > most) _klQ.copy(_klQ2.copy(G.fix).slerp(_klQ, most / turn));
        obj.quaternion.copy(_klQ).multiply(G.q);
      }
      G.fix.copy(_klQ); G.fixOf = obj;
      // (his other hand lags or doesn't quite reach as he starts and stops: that never pushes the head into the ground, BUG-136)
      if (w > 0.5 && G.state !== 'swing' && G.state !== 'lie') {
        const S = keloLongShape(obj), len = S.len * obj.scale.x;
        _klR1.copy(_klP);                              // (keloLongLow uses _klP itself)
        const floor = Math.min(G.ground, keloLongLow(obj, S, G.R, G.q, G.d));
        for (let i = 0; i < 3; i++) {                  // (a wide head turns its corner down as it comes up)
          const low = keloLongLow(obj, S, _klR1, obj.quaternion, G.d) - floor;
          if (low > -0.01) break;
          _klA.copy(keloLongPoint(obj, 0, _klT)).sub(keloLongPoint(obj, 1, _klW)).normalize().applyQuaternion(obj.quaternion);
          const y = _klA.y < 0 ? Math.min(0, _klA.y - low / G.d) : Math.max(0, _klA.y + low / Math.max(0.2, len - G.d)), h = Math.hypot(_klA.x, _klA.z);
          if (h < 0.05) break;
          const c = Math.sqrt(1 - y * y) / h;
          obj.quaternion.premultiply(_klQ.setFromUnitVectors(_klA, _klW.set(_klA.x * c, y, _klA.z * c)));
        }
        _klP.copy(_klR1);
      }
      if (G.state === 'side') { const s = keloRightHand.userData.side || 1; _klP.lerp(keloGroup.worldToLocal(keloRightHand.localToWorld(_klT.set(-s * 0.036, -KELO_PALM - 0.012, 0))), smoothstep((G.fade - 0.5) * 2)); }   // (in the hollow of his fist)
      // the grip point on the tool that belongs in his right palm
      _klT.copy(G.R);
      const jack = keloLongKind(obj) === 'jack', bow = Boolean(G.bow);
      keloLongPoint(obj, G.d, _klW);
      if (jack) _klW.x -= 0.3 * obj.scale.x;
      _klW.applyQuaternion(obj.quaternion);
      if (G.half > 0.03 || G.inward || bow) _klW.add(_klN.set(-G.inward, 0, (G.half > 0.03 ? G.half * (G.face || 1) : 0) + (G.bow || 0)).applyQuaternion(_klQ.copy(keloLongShape(obj).toFrame).invert()).applyQuaternion(obj.quaternion));
      obj.position.copy(_klP).sub(_klW);
      if (wet) { obj.position.lerp(G.wade.P, wet); obj.quaternion.slerp(G.wade.q, wet); }
      return true;
    }
