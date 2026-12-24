// Kelo-bot-1 — js/weldgloves.js
// Loaded after js/welding.js. His leather welding gloves (assets/models/items/welding-gloves.glb), really put on and
// taken off (BUG-78): he picks a glove up off the welder by its cuff, it hangs slack from his fist, he holds the cuff
// open over the fingers of the other hand and pulls it down over them to past the wrist, every finger in its own
// glove finger; then the second one with the gloved hand. Off: pulled by the fingertips and laid back on the welder.
// The glove he picks up is the glove he wears: one mesh each, bent every frame along its length (a row of frames from
// the fingertips to the cuff) and along each finger. Where a hand is in it, it follows that hand's own bones; where
// nothing is in it, it hangs as leather does. Nothing is worked out while they lie on the welder.
// Lengths in the hand's own units (1.6 to the metre): y from the wrist, + toward the elbow, the fingers at -y; z across
// the hand, + at the thumb; h through it, + on the back. The same numbers as tools/blender/items/models/welding-gloves.py.
const WELD_GLOVE = {
  H: 0.022, apart: 0.121, mouth: 0.2385, tip: -0.163, knuckle: -0.083,
  fingers: [{ z: 0.034, out: 0.24 }, { z: 0, out: 0 }, { z: -0.034, out: -0.24 }], thumb: { y: -0.032, z: 0.046, out: 0.75 },
  half: [[-0.165, 0.046, 0.012], [-0.094, 0.046, 0.012], [-0.083, 0.057, 0.0165], [-0.06, 0.06, 0.0185], [-0.03, 0.062, 0.0185], [0, 0.069, 0.017], [0.03, 0.079, 0.018], [0.08, 0.09, 0.02], [0.14, 0.1, 0.021], [0.24, 0.1155, 0.022]],   // slack: y, half width, half height
  round: [[-0.165, 0.046, 0.026], [-0.094, 0.037, 0.024], [-0.083, 0.043, 0.0305], [-0.06, 0.049, 0.034], [-0.03, 0.052, 0.036], [0, 0.056, 0.05], [0.03, 0.0625, 0.059], [0.08, 0.069, 0.067], [0.14, 0.074, 0.073], [0.24, 0.083, 0.082]],   // with a hand and forearm in it
  sleeve: [[0.026, 0.0775, 0.017], [0.05, 0.086, 0.019]],   // the cuff as it is modelled, where the hem lies on it
  palm: { x: 0.025, y: 0.088, z: 0.044 },   // his palm and a little over: half its thickness, its length, half its width
  knots: 26, grab: 0.19, pull: -0.125, over: 0.42,          // he takes the cuff here, the fingertips there; how far a glove slides on
  arm: KELO_ADULT ? { on: [-0.35, -0.25, -1.25, -0.4], off: [0.25, 0.5, -1.85, -0.6] } : { on: [-1.1, -0.25, -0.95, -0.6], off: [-0.5, 0.05, -1.25, -1.2] },
  across: 0.9,   // how far the other arm is turned in its shoulder, to reach across to it (all found by a search: palms within 2 cm, neither forearm in his body)
  openFrom: 0.12, openOver: 0.09, wrinkle: 1, fing: { w: 0.82, h: 1.24, tw: 0.86, th: 1.3 }, fore: 0.008, thumbIn: 0.012,   // the cuff stands open from here up; its folds; how much a finger with his in it is rounder than slack; the room round his forearm
  size: KELO_PROPS.hand   // (his hands are 1.25 times as big in the adult proportions, and his gloves with them)
  // arm: the arm that gets the glove: shoulder x, z, elbow x, shoulder y (his +x arm; mirrored)
};
const weldGloves = { left: null, right: null, asked: false, ms: 0 };
// The same for his thin nitrile gloves (assets/models/items/nitrile-gloves.glb, js/nitrilegloves.js): a skin that lies
// flat and stretches tight over his hand. The numbers of tools/blender/items/models/nitrile-gloves.py.
const NITRILE_GLOVE = Object.assign({}, WELD_GLOVE, {
  H: 0.004, apart: 0.09, mouth: 0.0632, tip: -0.1605, snug: 0.002, palm: { x: 0.03, y: 0.094, z: 0.039 },   // (his palm as it is drawn)
 
  half: [[-0.165, 0.044, 0.0029], [-0.094, 0.044, 0.0029], [-0.083, 0.051, 0.0029], [-0.06, 0.053, 0.0029], [-0.03, 0.051, 0.0029], [0, 0.049, 0.0029], [0.03, 0.053, 0.0029], [0.066, 0.06, 0.0029]],
  round: [[-0.165, 0.046, 0.024], [-0.094, 0.048, 0.026], [-0.083, 0.05, 0.0275], [-0.06, 0.05, 0.029], [-0.03, 0.05, 0.0295], [0, 0.05, 0.036], [0.02, 0.05, 0.05], [0.066, 0.05, 0.05]],
  grab: 0.052, peelAt: 0.058, over: 0.24, openFrom: 0.02, openOver: 0.03, wrinkle: 0.35, fing: { w: 0.97, h: 5.6, tw: 1, th: 5.8 }, fore: 0.0042, thumbIn: 0.012
});
const nitrileGloves = { left: null, right: null, asked: false, nitrile: true };
const wgMore = [];   // his other pairs (js/workgloves.js), each { left, right, busy }: bent and shown as these two are
const WG_PACE = 0.6;   // a change of gloves takes a few seconds: every move of it in this share of the time written beside it
const _wglA = new THREE.Vector3(), _wglB = new THREE.Vector3(), _wglC = new THREE.Vector3(), _wglQ = new THREE.Quaternion(), _wglQ2 = new THREE.Quaternion(), _wglM = new THREE.Matrix4(), _wglP = new THREE.Matrix4(), _wglE = new THREE.Euler();
const wgLerp = (a, b, k) => a + (b - a) * k, wgStep = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function wgHalf(table, y) {
      let i = 0; while (i < table.length - 2 && table[i + 1][0] < y) i++;
      const a = table[i], b = table[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
      return [wgLerp(a[1], b[1], t), wgLerp(a[2], b[2], t)];
    }
const weldGloveHand = side => side === 'left' ? keloLeftHand : keloRightHand;
const weldGloveSide = side => side === 'left' ? -1 : 1;

// The real model, once: each glove's points and where each of them belongs (which finger, how far along it)
function weldGlovesLoad() {
      if (weldGloves.asked || !weldRig.group || typeof loadRealModelFile !== 'function' || typeof REAL_MODELS === 'undefined') return;
      const entry = REAL_MODELS.find(e => /welding-gloves/.test(e.file));
      if (!entry) return;
      weldGloves.asked = true;
      loadRealModelFile(entry).then(root => { if (root) { weldGlovesFrom(root); syncWeldRig(); } });
    }
function weldGlovesFrom(root, set = weldGloves, W = WELD_GLOVE, home = weldRig.group) {
      const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
      for (const side of ['left', 'right']) {
        const s = weldGloveSide(side), g = { W, lo: W.tip, hi: W.mouth, side, s, group: new THREE.Group(), parts: [], at: 'cart', by: null, grab: 'cuff', lie: 1, sl: 0, d: 0, hold: 0, fit: 0, rest: null, P: [], Q: [], fill: [], tail: null, key: '' };
        for (let i = 0; i < W.knots; i++) { g.P.push(new THREE.Vector3()); g.Q.push(new THREE.Quaternion()); g.fill.push(0); }
        g.group.name = (set.nitrile ? 'nitrileGlove ' : set.kind ? set.kind + 'Glove ' : 'weldGlove ') + side;
        meshes.forEach(m => { const p = weldGlovePart(m, s, W); if (p) { g.parts.push(p); g.group.add(p.mesh); } });
        g.group.userData.vsVehicle = true;   // (on his hands: nothing that stands in a vehicle's way. The excavator was held fast by the leather gloves he had on, BUG-547)
        home.add(g.group);
        set[side] = g;
      }
      if (set === weldGloves) weldGlovesSettle(weldSetupState().glovesAt);   // (loaded late, he may have them on already)
    }
function weldGlovePart(m, s, W = WELD_GLOVE) {
      const G = m.geometry, P = G.attributes.position, uv = G.attributes.uv, ix = G.index, U = typeof ITEM_LIFE_SCALE === 'number' ? ITEM_LIFE_SCALE : 1.6;
      const at = i => ix ? ix.getX(i) : i, n = ix ? ix.count : P.count, name = m.material.name || '';
      const own = new Map(), src = [], idx = [];
      for (let t = 0; t + 2 < n; t += 3) {
        if (P.getX(at(t)) * s < 0) continue;
        for (let k = 0; k < 3; k++) { const i = at(t + k); let q = own.get(i); if (q === undefined) { q = src.length; src.push(i); own.set(i, q); } idx.push(q); }
      }
      if (!src.length) return null;
      const c = src.length, same = new Uint32Array(c), spots = new Map();
      const L = new Float32Array(c * 3), fin = new Int8Array(c).fill(-1), F = new Float32Array(c * 4), D = W.fingers.map(f => ({ y: W.knuckle, z: f.z, out: f.out, reach: 0.034, from: -0.006, to: 0.014 }));
      D.push({ y: W.thumb.y, z: W.thumb.z, out: W.thumb.out, reach: 0.03, from: 0.0, to: 0.03 });
      src.forEach((i, q) => {
        const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), id = Math.round(X * 2e4) + ',' + Math.round(Y * 2e4) + ',' + Math.round(Z * 2e4);
        if (!spots.has(id)) spots.set(id, q); same[q] = spots.get(id);
        const h = Y * U - W.H, z = s * X * U - W.apart, y = Z * U;
        L[q * 3] = h; L[q * 3 + 1] = y; L[q * 3 + 2] = z;
        if (!/hide|nitrile|knit|coat/.test(name)) return;
        // (the thumb first: its root lies beside the palm, clear of the fingers)
        let best = -1, bw = 9, bl = 0, bk = 0;
        for (const k of [3, 0, 1, 2]) {
          const d = D[k], dz = z - d.z, dy = y - d.y, l = dz * Math.sin(d.out) - dy * Math.cos(d.out), w = dz * Math.cos(d.out) + dy * Math.sin(d.out);
          const late = k < 3 ? (h > 0 ? 0.016 : 0.004) : 0;   // (over the back of the hand the skin stays with the palm a little longer: his palm's square end is under it)
          const kw = wgStep((l - d.from - late) / (d.to - d.from)) * (k === 3 ? wgStep((z - 0.038) / 0.022) : 1);
          if (kw <= 0 || Math.abs(w) > d.reach || (k < 3 && y > W.knuckle + 0.01)) continue;
          if (Math.abs(w) < bw) { bw = Math.abs(w); best = k; bl = l; bk = kw; F[q * 4 + 2] = w; }
          if (k === 3) break;
        }
        if (best >= 0) { fin[q] = best; F[q * 4] = bk; F[q * 4 + 1] = bl; }
      });
      const sewn = name === 'hide' && wgSewn(idx, same, L, fin, F, D), off = name === 'welt' && !W.look ? wgHemOff(L, W) : null;
      const split = !W.look && !/nitrile/.test(name), nap = split && typeof SURFACES !== 'undefined' ? SURFACES.leather.tile / SURFACES.suede.tile : 1;   // (laid out for grain leather; welding gloves are split leather, matt, with a short nap)
      const geo = new THREE.BufferGeometry(), dyn = a => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); return b; };
      geo.setAttribute('position', dyn(new Float32Array(c * 3))); geo.setAttribute('normal', dyn(new Float32Array(c * 3)));
      if (uv) { const a = new Float32Array(c * 2); src.forEach((i, q) => { a[q * 2] = uv.getX(i) * nap; a[q * 2 + 1] = uv.getY(i) * nap; }); geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
      geo.userData.surfaceUV = 'glove';   // (laid out already: js/surfaces.js would swap the shape for a copy of its own)
      geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.6);
      const thin = /nitrile/.test(name), color = thin ? 0x2257b8 : /hide/.test(name) ? 0x802b1a : /cuff/.test(name) ? 0x2b2421 : 0xd9ad52;
      const mat = W.look ? workGloveMat(W, name) : thin ? weldMat(color, 0.42, 0, { side: THREE.DoubleSide }) : /welt/.test(name) || typeof surfaceMaterial !== 'function' ? weldMat(color, 0.8, 0, { side: THREE.DoubleSide }) : wgCreased(geo, L, fin, F, name);
      const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.realModel = true;
      const half = new Float32Array(c * 2); for (let q = 0; q < c; q++) { const a = wgHalf(W.half, L[q * 3 + 1]); half[q * 2] = a[0]; half[q * 2 + 1] = a[1]; }
      // (their shadow: a coarser skin over the same points, each finger by itself; the hem casts none of its own)
      if (!thin && !W.look && typeof weldCoarse === 'function') { mesh.castShadow = false; mesh.userData.noShadow = true; if (name !== 'welt') { const low = new THREE.BufferGeometry(); low.setAttribute('position', geo.attributes.position); low.setIndex(weldCoarse(c, (i, v) => v.set(L[i * 3] + (fin[i] + 1) * 10, L[i * 3 + 1], L[i * 3 + 2]), idx, 0.02)); low.boundingSphere = geo.boundingSphere; mesh.add(weldShadowMesh(low)); } }
      return { mesh, tuck: name === 'hide', L, fin, F, half, same, idx, n: c, off, sewn };
    }
// Split leather in the glove's colour, with what wear leaves on it: a dark crease across the palm side of each joint, soot on the fingertips,
// the folds of the cuff a little darker than its ridges (in the points' own colours: no picture more, no draw more)
const wgHide = new Map();
function wgCreased(geo, L, fin, F, name) {
      const n = L.length / 3, C = new Float32Array(n * 3), line = (d, w) => Math.exp(-Math.pow(d / w, 2));
      for (let i = 0; i < n; i++) {
        const h = L[i * 3], y = L[i * 3 + 1], z = L[i * 3 + 2], k = fin[i], l = F[i * 4 + 1]; let v = 1;
        if (k >= 0) v -= (h < 0 ? 0.34 : 0.16) * (line(l - (k === 3 ? 0.030 : 0.036), 0.0045) + 0.8 * line(l - 0.004, 0.006)) + 0.22 * wgStep((l - 0.052) / 0.03);
        else if (name === 'cuff') v -= 0.16 * (0.5 - 0.5 * Math.sin(y * 150 + 2.4 * Math.sin(z * 24)));
        else v -= (h < 0 ? 0.22 : 0.10) * line(y + 0.05 + 0.25 * Math.abs(z), 0.007) + 0.20 * line(y - 0.004, 0.012);
        C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = Math.max(0.4, v);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); const color = /hide/.test(name) ? 0x802b1a : 0x2b2421; let m = wgHide.get(color);
      if (!m) { m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }); surfaceDress(m, 'suede'); m.vertexColors = true; m.userData.keepLook = true; wgHide.set(color, m); }
      return m;
    }
// A glove whose fingers are pieces of their own, sewn in (the welding gloves): each goes whole with its finger, its round root turning in the
// knuckle as in a socket, and stays round in a closed fist. False for one skin over all (the others): those bend by where a point lies
function wgSewn(idx, same, L, fin, F, D) {
      const n = same.length, up = Uint32Array.from(same), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, of = new Map();
      for (let t = 0; t < idx.length; t += 3) for (const k of [1, 2]) { const a = root(idx[t]), b = root(idx[t + k]); if (a !== b) up[b] = a; }
      for (let i = 0; i < n; i++) { const r = root(i); let p = of.get(r); if (!p) of.set(r, p = { v: [], y0: 9, y1: -9, y: 0, z: 0 }); const y = L[i * 3 + 1]; p.v.push(i); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y); p.y += y; p.z += L[i * 3 + 2]; }
      if (of.size < 5) return false;
      of.forEach(p => {
        const y = p.y / p.v.length, z = p.z / p.v.length; let k = -1, bw = 9;
        if (p.y1 - p.y0 < 0.115) for (let i = 0; i < 4; i++) { const d = D[i], w = Math.abs((z - d.z) * Math.cos(d.out) + (y - d.y) * Math.sin(d.out)); if (w < bw) { bw = w; k = i; } }
        const d = D[k]; p.v.forEach(i => { fin[i] = k; if (k < 0) return; const dz = L[i * 3 + 2] - d.z, dy = L[i * 3 + 1] - d.y; F[i * 4] = 1; F[i * 4 + 1] = dz * Math.sin(d.out) - dy * Math.cos(d.out); F[i * 4 + 2] = dz * Math.cos(d.out) + dy * Math.sin(d.out); });
      });
      return true;
    }
// The hem: how far each point of it stands off the leather. Kept as it is while the cuff opens (stretched with it, it stood out as a loose collar);
// its place on the leather goes into L
function wgHemOff(L, W) {
      const n = L.length / 3, off = new Float32Array(n), e = 2 / 0.8;
      for (let i = 0; i < n; i++) {
        const [a, b] = wgHalf(W.sleeve, L[i * 3 + 1]), h = Math.abs(L[i * 3]), z = Math.abs(L[i * 3 + 2]); let lo = -b * 0.5, hi = 0.02;
        for (let t = 0; t < 24; t++) { const o = (lo + hi) / 2; if (Math.pow(z / (a + o), e) + Math.pow(h / (b + o), e) > 1) lo = o; else hi = o; }
        off[i] = lo; L[i * 3] *= b / (b + lo); L[i * 3 + 2] *= a / (a + lo);
      }
      return off;
    }

// Where a glove lies on the welder: palm down, its cuff toward him (at: the model's own middle, on the welder's top)
function weldGloveRest(g) {
      if (g.rest) return g.rest;
      const o = weldMark('glovesRest'); o.y -= 0.007;   // (the mark is a hair over the welder's top)
      return { o, yaw: 0 };
    }
// The pair as it was set down from his hands: it stays lying just there
function weldGlovesLaid(obj) {
      if (!obj) return;
      weldGloves.pair = null; weldGloves.pairW = 0; weldGlovesSettle('cart');
      obj.updateWorldMatrix(true, false);
      const e = _wglE.setFromQuaternion(obj.getWorldQuaternion(_wglQ), 'YXZ'), o = obj.getWorldPosition(new THREE.Vector3()), top = weldMark('glovesRest', _wglA).y - 0.007;
      ['left', 'right'].forEach(k => { const g = weldGloves[k]; if (g) { g.rest = { o: o.clone().setY(top), yaw: e.y }; g.key = ''; } });
    }

// --- Where every part of a glove is ----------------------------------------------------------------------------
// Three ways it can be, as frames along it from fingertips to cuff: lying, hanging from a fist, or on (or on its way
// over) a hand; mixed by how far it is from one to the next, so it never jumps.
const _wglR = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
// (a glove being peeled off is turned inside out: what is past the fold, g.fold, goes back over the rest and out beyond
// his fingertips, so it reaches from the fold to as far beyond it as its cuff was before it)
const wgKnotY = (g, i) => g.lo + (g.hi - g.lo) * i / (g.W.knots - 1);
const wgFrom = g => g.grab === 'cuff' ? g.W.grab : g.grab === 'peel' ? (g.fold >= g.W.peelAt ? g.W.peelAt : 2 * g.fold - g.W.peelAt) : g.W.pull;
// (the skin he holds, out from the middle of the arm in it)
const wgOut = (g, y) => g.grab === 'cuff' ? wgHalf(g.W.round, y)[1] : g.grab === 'peel' ? wgHalf(g.W.round, y)[1] * wgStep((y + 0.19) / 0.05) : 0;
function wgLying(g, y, out) {
      const R = weldGloveRest(g), s = g.s, W = g.W;
      // the hand's x is up (its back), y toward him, z across: the turn the model was laid out with
      _wglM.makeBasis(_wglA.set(0, s, 0), _wglB.set(0, 0, 1), _wglC.set(s, 0, 0)); out.q.setFromRotationMatrix(_wglM);
      _wglQ.setFromAxisAngle(_wglA.set(0, 1, 0), R.yaw); out.q.premultiply(_wglQ);
      out.p.set(s * W.apart, W.H, y - (W.mouth + W.tip) / 2).multiplyScalar(W.size).applyQuaternion(_wglQ).add(R.o);
      return out;
    }
// Hanging: from the cuff the fingers point down, from the fingertips the cuff does; its loose end trails his moves
function wgHangAxis(g, palm, dt) {
      const L = 0.3, T = g.tail || (g.tail = palm.clone().add(_wglA.set(0, -L, 0))), k = 1 - Math.exp(-7 * dt);
      T.x += (palm.x - T.x) * k; T.z += (palm.z - T.z) * k; T.y = palm.y - L;
      const a = _wglA.copy(T).sub(palm); a.x = Math.max(-0.2, Math.min(0.2, a.x)); a.z = Math.max(-0.2, Math.min(0.2, a.z));
      return (g.hangDir || (g.hangDir = new THREE.Vector3())).copy(a.normalize());
    }
function wgHanging(g, y, palm, out) {
      const cuff = g.grab === 'cuff', W = g.W, from = wgFrom(g), dir = g.hangDir;
      // (swung up off the welder the short way: by its cuff its back ends up away from him, by the fingertips toward him)
      const ry = keloGroup.rotation.y, f = (cuff ? 1 : -1) * g.s, Y = _wglB.copy(dir).multiplyScalar(cuff ? -1 : 1), X = _wglC.set(Math.sin(ry) * f, 0, Math.cos(ry) * f);
      X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-4) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize();
      const Z = new THREE.Vector3().crossVectors(X, Y); _wglM.makeBasis(X, Y, Z); out.q.setFromRotationMatrix(_wglM);
      const u = (y - from) * W.size; out.p.copy(palm);
      if (cuff ? u <= 0 : u >= 0) { out.p.addScaledVector(Y, u); return out; }
      // what stands above his fist folds over it
      // (and stands up again as he brings the cuff to his other hand)
      const top = 1.9 * (1 - wgStep(g.sl / 0.3)) + 1e-4, r = 0.0275, t = Math.abs(u), a = Math.min(top, t / r), sg = cuff ? 1 : -1, over = X.clone().multiplyScalar(-g.s), more = Math.max(0, t - top * r);   // (back the way it lay)
      out.p.addScaledVector(Y, sg * (r * Math.sin(a) + more * Math.cos(a))).addScaledVector(over, r * (1 - Math.cos(a)) + more * Math.sin(a));
      _wglQ.setFromAxisAngle(Z, a * g.s * sg); out.q.premultiply(_wglQ);
      return out;
    }
// On his arm at `a` (0 his wrist, + toward the elbow); past his fingertips there is nothing in it and it droops
function wgOnArm(g, a, hand, out, droop) {
      const elbow = hand.parent, tip = -0.151, k = wgStep((a + 0.03) / 0.06);
      hand.getWorldQuaternion(out.q);
      if (k > 0) out.q.slerp(elbow.getWorldQuaternion(_wglQ), k);
      if (a >= 0) { out.p.set(hand.position.x, hand.position.y + a * g.W.size, hand.position.z); elbow.localToWorld(out.p); return out; }
      out.p.set(0, Math.max(a, tip), 0); hand.localToWorld(out.p);
      if (a >= tip) return out;
      const over = (tip - a) * g.W.size, dir = _wglA.set(0, -1, 0).applyQuaternion(out.q), dn = _wglB.set(0, -1, 0), full = dir.angleTo(dn), ax = _wglC.crossVectors(dir, dn);
      if (ax.lengthSq() < 1e-6 || droop <= 0) { out.p.addScaledVector(dir, over); return out; }
      ax.normalize(); let turned = 0; const N = 8, d = new THREE.Vector3();
      for (let i = 0; i < N; i++) { const e = over * (i + 0.5) / N; turned = full * droop * 0.94 * (1 - Math.exp(-Math.pow(e / 0.12, 2))); out.p.addScaledVector(d.copy(dir).applyAxisAngle(ax, turned), over / N); }
      out.q.premultiply(_wglQ.setFromAxisAngle(ax, turned));
      return out;
    }
// The point of the glove his other hand holds (on the slack cuff its middle; on the open cuff its palm side)
function weldGloveHoldAt(g, d, out = new THREE.Vector3(), droop = 1) {
      const hand = weldGloveHand(g.side), y = wgFrom(g);
      wgOnArm(g, y - d, hand, _wglR, g.grab === 'cuff' ? droop : 0);
      const r = wgOut(g, y);
      return out.set(-g.s * r * g.W.size, 0, 0).applyQuaternion(_wglR.q).add(_wglR.p);
    }
function weldGloveLyingAt(g, y, out = new THREE.Vector3()) { return out.copy(wgLying(g, y, _wglR).p); }

// One way it can be, as a row of frames. A turn has two ways round: a row keeps the way it had in the last frame, so a
// mix of two rows that are half a turn apart goes on smoothly and never swings over to the other side.
function wgRow(g, name, anchor, at) {
      const N = g.W.knots, rows = g.rows || (g.rows = {}); let r = rows[name];
      if (!r) r = rows[name] = { p: Array.from({ length: N }, () => new THREE.Vector3()), q: Array.from({ length: N }, () => new THREE.Quaternion()), was: null, seq: -1 };
      for (let i = 0; i < N; i++) { const f = at(i); r.p[i].copy(f.p); r.q[i].copy(f.q); }
      const flip = q => q.set(-q.x, -q.y, -q.z, -q.w), A = r.q[anchor], seq = g.seq || 0;
      const other = ['hang', 'lying', 'worn'].map(k => k !== name && rows[k]).find(o => o && o.seq === seq);
      const ref = r.seq === seq && r.was ? r.was : other ? other.was : null;
      if (ref && ref.dot(A) < 0) flip(A);
      for (let i = anchor + 1; i < N; i++) if (r.q[i].dot(r.q[i - 1]) < 0) flip(r.q[i]);
      for (let i = anchor - 1; i >= 0; i--) if (r.q[i].dot(r.q[i + 1]) < 0) flip(r.q[i]);
      (r.was || (r.was = new THREE.Quaternion())).copy(A); r.seq = seq;
    }
function wgTurn(q, b, t) {
      const c = Math.max(-1, Math.min(1, q.dot(b))); let u = 1 - t, v = t;
      if (c < 0.9995) { const th = Math.acos(Math.max(c, -0.995)), sn = Math.sin(th); u = Math.sin(u * th) / sn; v = Math.sin(v * th) / sn; }
      return q.set(q.x * u + b.x * v, q.y * u + b.y * v, q.z * u + b.z * v, q.w * u + b.w * v).normalize();
    }

// One glove, bent to where it is now
function weldGloveShape(g, dt) {
      g.group.quaternion.identity(); g.group.scale.setScalar(1);   // (it is bent in the world's own directions; wgRides turned it)
      const W = g.W, N = W.knots, hand = weldGloveHand(g.side), by = g.by ? weldGloveHand(g.by) : null, palm = by ? weldPalmWorld(new THREE.Vector3(), by) : null;
      if (palm && g.at === 'carried') { const ry = keloGroup.rotation.y; palm.x += Math.sin(ry) * g.s * 0.018; palm.z += Math.cos(ry) * g.s * 0.018; }   // (both in one fist, one before the other)
      const wear = g.at === 'on' ? 1 : g.sl, lie = g.at === 'cart' ? 1 : g.at === 'on' ? 0 : g.lie, cuff = g.grab === 'cuff', peel = g.grab === 'peel', from = wgFrom(g);
      g.lo = peel ? Math.min(W.tip, 2 * g.fold - W.mouth) : W.tip; g.hi = peel ? g.fold : W.mouth;
      if (palm && lie < 1 && wear < 1) wgHangAxis(g, palm, dt);
      const droop = cuff ? 1 : 0;
      const anchor = Math.max(0, Math.min(N - 1, Math.round((from - g.lo) / (g.hi - g.lo) * (N - 1)))), hangs = palm && lie < 1 && wear < 1, lies = lie > 0 && wear < 1, worn = wear > 0;
      if (hangs) wgRow(g, 'hang', anchor, i => wgHanging(g, wgKnotY(g, i), palm, _wglR));
      if (lies) wgRow(g, 'lying', anchor, i => (g.box ? wgFromBox(g, wgKnotY(g, i), palm, _wglR) : wgLying(g, wgKnotY(g, i), _wglR)));
      if (worn) wgRow(g, 'worn', anchor, i => wgOnArm(g, wgKnotY(g, i) - g.d, hand, _wglR, droop));
      for (let i = 0; i < N; i++) {
        const y = wgKnotY(g, i), P = g.P[i], Q = g.Q[i], R = g.rows, first = hangs ? R.hang : lies ? R.lying : R.worn;
        P.copy(first.p[i]); Q.copy(first.q[i]);
        if (hangs && lies) { P.lerp(R.lying.p[i], lie); wgTurn(Q, R.lying.q[i], lie); }
        if (worn && first !== R.worn) { P.lerp(R.worn.p[i], wear); wgTurn(Q, R.worn.q[i], wear); }
        // how full: round where his arm is in it, half open where it hangs, flat where it lies
        const inIt = wgStep((y - g.d + 0.165) / 0.04), open = cuff ? wgStep((y - W.openFrom) / W.openOver) : 0;
        g.fill[i] = wgLerp(wgLerp(0.3 + 0.12 * Math.sin(y * 31 + g.s), 0, lie), Math.max(inIt, open, 0.3), wear);
      }
      // drawn into his fist: the leather he holds follows his palm exactly, what is on the other hand stays there
      if (palm && g.hold > 0) {
        const f = Math.max(0, (from - g.lo) / (g.hi - g.lo) * (N - 1)), i0 = Math.min(N - 2, Math.floor(f)), A = _wglA.copy(g.P[i0]).lerp(g.P[i0 + 1], f - i0);
        if (cuff || peel) A.add(_wglB.set(-g.s * wgOut(g, from) * wear * W.size, 0, 0).applyQuaternion(g.Q[i0]));
        const E = palm.clone().sub(A).multiplyScalar(g.hold);
        for (let i = 0; i < N; i++) {
          const y = wgKnotY(g, i), near = Math.exp(-Math.pow((y - from) / 0.05, 2)), ramp = peel ? wgStep((g.fold + 0.004 - y) / Math.max(0.03, g.fold - from)) : cuff ? wgStep((y - 0.02) / (from - 0.02)) : wgStep((-0.02 - y) / (-0.02 - from));
          g.P[i].addScaledVector(E, wgLerp(wgLerp(1, near, lie), ramp, wear));
        }
        g.err = E.length();
      }
      weldGloveBend(g, hand, wear, lie);
      wgBent(g, hand);
    }
const _wglKnotHalf = new Float32Array(2 * WELD_GLOVE.knots), _wglF = [0, 1, 2, 3].map(() => ({ b: new THREE.Vector3(), q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), j: 0, bend: 0 }));
function wgFrameAt(g, y, p, q) {
      const N = g.W.knots, f = Math.max(0, Math.min(N - 1.0001, (y - g.lo) / (g.hi - g.lo) * (N - 1))), i = f | 0;
      p.copy(g.P[i]).lerp(g.P[i + 1], f - i); if (q) q.copy(g.Q[i]).slerp(g.Q[i + 1], f - i);
    }
function weldGloveBend(g, hand, wear, lie) {
      const W = g.W, peel = g.grab === 'peel', u = hand.userData, s = g.s, N = W.knots, inF = wear * wgStep(1 - g.d / 0.075), slack = (1 - lie) * (1 - inF);
      // the fingers: his own where they are in, slightly curled and loose where they are empty
      for (let k = 0; k < 4; k++) {
        const f = _wglF[k], t = k === 3, d = t ? W.thumb : W.fingers[k], his = t ? { a: u.thumb, b: u.thumbTip } : { a: u.fingers[k].base, b: u.fingers[k].tip };
        const y0 = t ? W.thumb.y : W.knuckle; wgFrameAt(g, y0, f.b, _wglQ);
        const x = t ? -s * W.thumbIn * inF : -s * 0.003 * inF, z = wgLerp(d.z, his.a.position.z, inF);
        f.b.add(_wglA.set(x, t ? (his.a.position.y - y0) * inF : 0, z).multiplyScalar(W.size).applyQuaternion(_wglQ));
        const curl = slack * (0.22 + 0.13 * Math.sin(k * 2.1 + s));
        f.q1.setFromEuler(_wglE.set(-d.out * (1 - 0.45 * slack), 0, -s * curl)); f.q2.setFromEuler(_wglE.set(0, 0, -s * curl * 1.4));
        f.q1.slerp(his.a.quaternion, inF); f.q2.slerp(his.b.quaternion, inF);
        f.bend = 2 * Math.acos(Math.min(1, Math.abs(f.q2.w))); f.bend1 = 2 * Math.acos(Math.min(1, Math.abs(f.q1.w)));
        f.q1.premultiply(_wglQ); f.q2.premultiply(f.q1); f.j = t ? 0.03 : 0.036; f.fill = inF;
      }
      // how thick at each knot
      const hem = g.parts.some(p => p.off), wide = [], high = [], fore = Math.max(0, weldGloveFore(hand, W) + W.fore), cuffG = g.grab === 'cuff', from = wgFrom(g);
      for (let i = 0; i < N; i++) {
        const y = wgKnotY(g, i), a = wgHalf(W.half, y), b = wgHalf(W.round, y), k = g.fill[i], more = y > 0 ? Math.max(1, wgLerp(1, fore / b[1], wear * wgStep(hem ? (y + 0.01) / 0.13 : y / 0.05) * wgStep(1 - g.d / 0.2))) : 1;
        const fist = g.by && g.hold > 0 ? g.hold * (cuffG ? 1 - wear : 1) * Math.exp(-Math.pow((y - from) / 0.032, 2)) : 0;   // (gathered in his fist)
        wide.push(wgLerp(1, b[0] / a[0] * more, k) * (1 - 0.62 * fist)); high.push(wgLerp(1, b[1] / a[1] * more, k) * (1 + 0.25 * fist));
      }
      const S = 1 / (g.hi - g.lo) * (N - 1), p = _wglA, q = _wglQ, v = _wglB, centre = _wglC.copy(g.P[N >> 1]);
      g.group.position.copy(centre); g.group.updateMatrixWorld(true);
      const knotHalf = _wglKnotHalf; if (peel) for (let i = 0; i < N; i++) { const a = wgHalf(W.half, wgKnotY(g, i)); knotHalf[i * 2] = a[0]; knotHalf[i * 2 + 1] = a[1]; }
      // (the ball of his thumb fills the palm side as it closes)
      const ball = inF * 0.95 * Math.max(0, Math.min(1, u.grip)); const cx = centre.x, cy = centre.y, cz = centre.z, wrist = 2 * Math.acos(Math.min(1, Math.abs(hand.quaternion.w))) * wear;
      const PALM = W.palm; _wglP.copy(hand.matrixWorld).invert();
      for (const part of g.parts) {
        const pos = part.mesh.geometry.attributes.position.array, L = part.L, F = part.F;
        for (let i = 0; i < part.n; i++) {
          const tuck = part.tuck && L[i * 3 + 1] > 0.02 ? 1 - (part.sewn ? 0.04 : 0.1) * wgStep((L[i * 3 + 1] - 0.02) / 0.015) : 1, y = L[i * 3 + 1], k = part.fin[i]; let kw = k >= 0 ? F[i * 4] : 0, h = L[i * 3] * tuck, z = L[i * 3 + 2] * tuck;
          let x0 = 0, y1 = 0, z0 = 0;
          const back = peel && y >= g.fold, yp = back ? 2 * g.fold - y : y;   // (turned inside out: over the part before the fold)
          if (peel) kw *= wgStep((g.fold - W.tip) / 0.02) * (back ? 1 - wgStep((y - g.fold) / 0.02) : 1);
          if (kw < 1) {
            const f = Math.max(0, Math.min(N - 1.0001, (yp - g.lo) * S)), a = f | 0, t = f - a, flat = hem ? 0.2 + 0.8 * wgStep(Math.abs(y - 0.032) / 0.03) : 1;   // (the hem's stitching holds it smooth)
            // folds round the wrist and up the loose cuff, deeper as the wrist bends
            const fold = 1 + (y > -0.02 ? flat * W.wrinkle * (0.035 * slack + 0.03 * wear + 0.1 * wrist * Math.exp(-Math.pow((y - 0.01) / 0.03, 2))) * Math.sin(y * 150 + 2.4 * Math.sin(z * 24 + s) + (h > 0 ? 0.016 : 0.004)) : 0);
            p.copy(g.P[a]).lerp(g.P[a + 1], t); q.copy(g.Q[a]).slerp(g.Q[a + 1], t);
            if (back) { const m = wgLerp(knotHalf[a * 2], knotHalf[a * 2 + 2], t) / part.half[i * 2], n = wgLerp(knotHalf[a * 2 + 1], knotHalf[a * 2 + 3], t) / part.half[i * 2 + 1]; z *= m; h *= n * 1.03; }   // (as wide as what it lies over now)
            v.set(s * h * wgLerp(high[a], high[a + 1], t) * fold * (h < 0 && z > 0 && y < 0 ? 1 + ball * Math.min(1, z / 0.03) * Math.exp(-Math.pow((y + 0.055) / 0.024, 2)) : 1), 0, z * wgLerp(wide[a], wide[a + 1], t) * fold);
            if (part.off) { const m = 1 + part.off[i] / Math.max(1e-4, Math.hypot(v.x, v.z)); v.x *= m; v.z *= m; }
            v.multiplyScalar(W.size).applyQuaternion(q).add(p);
            x0 = v.x; y1 = v.y; z0 = v.z;
          }
          if (kw > 0) {
            const f = _wglF[k], l = F[i * 4 + 1], w = F[i * 4 + 2], jk = wgStep((l - f.j + 0.011) / 0.022), pd = h < 0 ? 1 : 0;
            // leather folds into the bend of each joint on the palm side and pulls tight over the back of it
            const e1 = Math.exp(-Math.pow((l - f.j) / 0.009, 2)) * f.bend, e0 = Math.exp(-Math.pow((l - 0.004) / 0.011, 2)) * f.bend1, cr = pd * (0.16 * (e1 + e0) - 0.07 * (Math.exp(-Math.pow((Math.abs(l - f.j) - 0.013) / 0.006, 2)) * f.bend)) + (1 - pd) * -0.04 * (e1 + e0);
            const fw = wgLerp(1, k === 3 ? W.fing.tw : W.fing.w, f.fill), fh = wgLerp(1 + 0.12 * slack, k === 3 ? W.fing.th : W.fing.h, f.fill);
            q.copy(f.q1).slerp(f.q2, jk);
            p.copy(f.b).add(v.set(0, -Math.min(l, f.j) * W.size, 0).applyQuaternion(f.q1)); if (l > f.j) p.add(v.set(0, (f.j - l) * W.size, 0).applyQuaternion(f.q2));
            v.set(s * h * fh * (1 - cr), 0, w * fw * (1 + 0.4 * Math.max(0, cr))).multiplyScalar(W.size).applyQuaternion(q).add(p);
            if (kw < 1) { // round the knuckle, not straight across it: as far from it as on either side
              const ax = x0 - f.b.x, ay = y1 - f.b.y, az = z0 - f.b.z, bx = v.x - f.b.x, by = v.y - f.b.y, bz = v.z - f.b.z, mx = wgLerp(ax, bx, kw), my = wgLerp(ay, by, kw), mz = wgLerp(az, bz, kw);
              const m = Math.hypot(mx, my, mz) || 1, far = Math.min(1.7, wgLerp(Math.hypot(ax, ay, az), Math.hypot(bx, by, bz), kw) / m), o = h > 0 ? far : 1;
              x0 = f.b.x + mx * o; y1 = f.b.y + my * o; z0 = f.b.z + mz * o;
            } else { x0 = v.x; y1 = v.y; z0 = v.z; }
          }
          if (W.snug && inF > 0 && !back) { // (thin and tight: never inside his palm, its skin lies on it all round)
            v.set(x0, y1, z0).applyMatrix4(_wglP); const px = PALM.x + W.snug, pz = PALM.z + W.snug;
            if (v.y > -PALM.y && v.y < 0.004 && Math.abs(v.x) < px && Math.abs(v.z) < pz && kw < 1) {
              const dx = px - Math.abs(v.x), dz = pz - Math.abs(v.z);
              if (dx < dz) v.x += Math.sign(v.x || h * s || 1) * dx * inF; else v.z += Math.sign(v.z || z || 1) * dz * inF;
              v.applyMatrix4(hand.matrixWorld); x0 = v.x; y1 = v.y; z0 = v.z;
            }
          } else if (k === 3 && inF > 0) { // (the web between thumb and palm never sinks into his palm as the thumb closes: out to the nearest side of it)
            v.set(x0, y1, z0).applyMatrix4(_wglP);
            if (v.y > -PALM.y && v.y < 0 && Math.abs(v.x) < PALM.x && Math.abs(v.z) < PALM.z) {
              const dx = PALM.x - Math.abs(v.x), dz = PALM.z - Math.abs(v.z);
              if (dx < dz) v.x += Math.sign(v.x || 1) * dx * inF; else v.z += Math.sign(v.z || 1) * dz * inF;
              v.applyMatrix4(hand.matrixWorld); x0 = v.x; y1 = v.y; z0 = v.z;
            }
          }
          pos[i * 3] = x0 - cx; pos[i * 3 + 1] = y1 - cy; pos[i * 3 + 2] = z0 - cz;
        }
        weldGloveNormals(part);
      }
    }
// Smooth shading over the whole skin (points split for the leather's grain count as one)
function weldGloveNormals(part) {
      const G = part.mesh.geometry, P = G.attributes.position.array, M = G.attributes.normal.array, I = part.idx, S = part.same; M.fill(0);
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (let k = 0; k < 3; k++) { const j = S[I[t + k]] * 3; M[j] += nx; M[j + 1] += ny; M[j + 2] += nz; }
      }
      for (let i = 0; i < part.n; i++) { const j = S[i] * 3; if (S[i] !== i) continue; const l = Math.hypot(M[j], M[j + 1], M[j + 2]) || 1; M[j] /= l; M[j + 1] /= l; M[j + 2] /= l; }
      for (let i = 0; i < part.n; i++) { const j = S[i] * 3; if (S[i] !== i) { M[i * 3] = M[j]; M[i * 3 + 1] = M[j + 1]; M[i * 3 + 2] = M[j + 2]; } }
      G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true;
    }
// How thick his forearm is where the cuff goes over it, measured on what is drawn (every skin has its own)
const weldGloveForeOf = new Map();   // (for each kind of glove, each hand)
function weldGloveFore(hand, W = WELD_GLOVE) {
      let memo = weldGloveForeOf.get(W); if (!memo) weldGloveForeOf.set(W, memo = new WeakMap()); const on = typeof laDressed !== 'undefined' && laDressed.sig || '', was = memo.get(hand); if (was && was.on === on) return was.r;   // (again when he puts a jacket on)
      let r = 0; const elbow = hand.parent, v = new THREE.Vector3(), M = new THREE.Matrix4(), K = W.size; elbow.updateWorldMatrix(true, true); const inv = elbow.matrixWorld.clone().invert();
      const scan = o => {
        if (o === hand || !o.visible || /^cuff/.test(o.userData.moving || '')) return;   // (what stands out on his sleeve is not drawn under gloves: js/skins.js skinGloves)
        const P = o.isMesh && o.geometry && o.geometry.attributes.position;
        if (P) { M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const y = v.y - hand.position.y; if (y > -0.01 && y < W.mouth * K) r = Math.max(r, Math.hypot(v.x, v.z)); } }
        o.children.forEach(scan);
      };
      scan(elbow); r = Math.min(0.13, r || 0.064) / K; memo.set(hand, { on, r }); return r;
    }

// The pair in his hands, fetched from the shelf or on its way to the welder (BUG-98): these same two gloves, both cuffs
// in his fist and hanging from it, not a stiff pair floating between his hands. What he carries (js/items3d.js) stays the
// thing the game knows; only its picture is this one, from just after he has taken it until just before it is down.
function weldGlovesCarried(dt) {
      const K = typeof keloHand !== 'undefined' ? keloHand : null, D = K && K.down, U = K && K.up, obj = D ? D.obj : typeof carriedObject !== 'undefined' ? carriedObject : null, G = weldGloves;
      const mine = obj && obj.parent === keloGroup && /weld(ing|er'?s) (gloves|gauntlets)/i.test(obj.userData.itemName || obj.name || '');
      if (G.pair && G.pair !== (mine ? obj : null)) { // (down, or gone: back to what the saved setup says)
        G.pair.visible = true; G.pair = null; G.pairW = 0;
        ['left', 'right'].forEach(k => { if (G[k] && G[k].at === 'carried') { G[k].rest = null; G[k].tail = null; } }); weldGlovesSettle(weldSetupState().glovesAt);
      }
      if (!mine) return;
      weldGlovesLoad(); if (!G.left || G.busy || G.left.at === 'on') return;
      if (G.pair !== obj) { G.pair = obj; G.pairW = 0; ['left', 'right'].forEach(k => Object.assign(G[k], { at: 'carried', by: 'right', grab: 'cuff', d: WELD_GLOVE.over, sl: 0, tail: null, seq: (G[k].seq || 0) + 1 })); }
      const up = U && U.obj === obj ? U.k : 1, down = D ? 1 - (D.t - (D.contact - 0.45)) / 0.4 : 1;
      G.pairW = Math.max(0, Math.min(1, G.pairW + (D ? -1 : 1) * dt * 2.4)); const w = wgStep(Math.min(G.pairW, up, Math.max(0, Math.min(1, down))));
      obj.updateWorldMatrix(true, false); obj.visible = false;
      const e = _wglE.setFromQuaternion(obj.getWorldQuaternion(_wglQ), 'YXZ'), rest = { o: obj.getWorldPosition(new THREE.Vector3()), yaw: e.y };
      ['left', 'right'].forEach(k => { G[k].rest = rest; G[k].lie = 1 - w; G[k].hold = w; });
      setKeloGrip(keloRightHand, wgLerp(keloRightHand.userData.grip, 0.88, w));
    }

// One leather, heat or cut glove, bent to where it is now, unless nothing in it moved: true when it was bent again
// A glove that is on, his fingers and wrist as they were when it was last bent: it goes along with his hand as it is,
// nothing worked out again (bent every frame it cost 1.3 ms while he walked). True when that was enough
const _wgrM = new THREE.Matrix4(), _wgrI = new THREE.Matrix4(), _wgrNow = new Float32Array(37);
function wgBentLike(hand, out) {
      const u = hand.userData; let i = 0;
      const put = q => { out[i++] = q.x; out[i++] = q.y; out[i++] = q.z; out[i++] = q.w; };
      put(hand.quaternion); for (const f of u.fingers) { put(f.base.quaternion); put(f.tip.quaternion); } put(u.thumb.quaternion); put(u.thumbTip.quaternion);
      out[i++] = u.grip || 0; return i;
    }
function wgRides(g, hand) {
      if (g.at !== 'on' || g.by || !g.group.parent) { g.rides = null; return false; }
      const R = g.rides; if (!R || R.fore !== weldGloveFore(hand, g.W)) return false;   // (another sleeve under it: bent again)
      const n = wgBentLike(hand, _wgrNow);
      // (a hair's turn, under 2 degrees, waits for the sixth frame, the two gloves not in the same one)
      let off = 0; for (let i = 0; i < n; i++) off = Math.max(off, Math.abs(_wgrNow[i] - R.like[i]));
      R.n = (R.n || 0) + 1;
      if (off > 0.015 || (off > 0.002 && R.n >= (g.s > 0 ? 6 : 9))) return false;
      hand.updateWorldMatrix(true, false); g.group.parent.updateWorldMatrix(true, false);
      _wgrM.multiplyMatrices(hand.matrixWorld, R.rel).premultiply(_wgrI.copy(g.group.parent.matrixWorld).invert()).decompose(g.group.position, g.group.quaternion, g.group.scale);
      return true;
    }
// (just bent: how it lies on his hand, for the frames after)
function wgBent(g, hand) {
      if (g.at !== 'on' || g.by || !g.group.parent) { g.rides = null; return; }
      const R = g.rides || (g.rides = { like: new Float32Array(37), rel: new THREE.Matrix4() }); R.fore = weldGloveFore(hand, g.W);
      R.n = 0; wgBentLike(hand, R.like); g.group.updateWorldMatrix(true, false);
      R.rel.copy(_wgrI.copy(hand.matrixWorld).invert()).multiply(g.group.matrixWorld);
    }
function weldGloveFollow(g, hand, dt) {
      if (g.at === 'on' || (g.sl > 0 && g.at === 'held')) { // (in the glove his fingers stand a little apart, and go in straight)
        const k = g.at === 'on' ? 1 : wgStep(1 - g.d / 0.06), u = hand.userData;
        u.fingers.forEach((f, i) => { f.base.rotation.x = wgLerp(f.base.rotation.x, -(1 - i) * 0.17, k); });
        if (g.W === WELD_GLOVE && u.grip > 0.6) u.thumb.rotation.x = wgLerp(u.thumb.rotation.x, 0.5, k * wgStep((u.grip - 0.6) / 0.35));   // (closed round a handle his thumb lies against his first finger)
      }
      if (wgRides(g, hand)) return false;
      if (g.at === 'cart') { const R = weldGloveRest(g), key = 'cart' + R.o.toArray().map(v => v.toFixed(4)) + R.yaw.toFixed(4); if (key === g.key) return false; g.key = key; }
      else {
        // (bent again only when something in it moved)
        hand.updateWorldMatrix(true, true); const e = hand.matrixWorld.elements, u = hand.userData; let key = g.at + g.by + [g.lie, g.sl, g.d, g.hold].map(v => v.toFixed(4));
        for (const i of [0, 1, 2, 4, 5, 6, 12, 13, 14]) key += (e[i] * 5000 | 0) + ',';
        key += (u.fingers[1].base.rotation.z * 500 | 0) + ',' + (hand.parent.rotation.x * 500 | 0);
        if (g.by) { const b = weldGloveHand(g.by); b.updateWorldMatrix(true, false); for (const i of [0, 5, 10, 12, 13, 14]) key += ',' + (b.matrixWorld.elements[i] * 5000 | 0); if (g.sl < 1) key += performance.now(); }
        if (key === g.key) return false; g.key = key;
      }
      weldGloveShape(g, dt); return true;
    }
// His palm and wrist as his skin draws them, there or not: asked of the hand as it is now, for another skin brings its own (a list kept from the
// skin before left the new one's palm standing in the glove, and its corners came through the leather). What he holds stays as it is
function wgOwnPalm(hand, on) { for (const c of hand.children) if (c.isMesh && keloBuiltParts.has(c)) c.visible = on; }
const WG_NONE = { at: 'none', group: {} };   // (his leather pair is not loaded: the others still hide his fingers inside them)
// Every frame, after his pose is final (js/welding.js updateWeldingRigAfterPose)
function weldGlovesFrame(dt) {
      const t0 = performance.now(); let did = false; weldGlovesCarried(dt);
      const thin = nitrileGloves.left;
      for (const side of ['left', 'right']) if (thin && nitrileGloves[side].at !== 'box') did = nitrileGloveFrame(nitrileGloves[side], dt) || did;
      for (const q of wgMore) if (q.left && q.st) for (const side of ['left', 'right']) if (q.st) did = workGloveFrame(q, q[side], dt) || did;
      for (const side of ['left', 'right']) {
        const g = weldGloves[side] || WG_NONE;
        const shown = g !== WG_NONE && (g.at === 'carried' || state.weldSetup && (state.weldSetup.glovesAt === 'cart' || state.weldSetup.glovesAt === 'hands'));
        g.group.visible = Boolean(shown);
        const hand = weldGloveHand(side), bare = !(shown && g.at === 'on') && !(thin && nitrileGloves[side].at === 'on') && !wgMore.some(q => q[side] && q[side].at === 'on');
        // (inside a glove that is on, his own fingers are not drawn: in a tight fist the thumb came through the leather)
        if (hand && hand.userData.thumb) { hand.userData.thumb.visible = bare; hand.userData.fingers.forEach(q => { q.base.visible = bare; }); wgOwnPalm(hand, bare); }   // (nor his palm: its square corner showed by the first knuckle)
        if (!shown || !hand) continue;
        did = weldGloveFollow(g, hand, dt) || did;
      }
      if (did) weldGloves.ms = performance.now() - t0;
    }

// --- Putting them on and taking them off -------------------------------------------------------------------------
// His pose while he does (js/welding.js poseKeloForWelding, pose.kind 'glove'): the hand that gets the glove held out
// in front of his chest, the other one going where the glove is held
function weldGlovePose(pose, dt, gy) {
      const o = pose.worn, h = pose.hold, s = weldGloveSide(o), T = WELD_GLOVE.arm[pose.arm === 'peel' ? 'on' : pose.arm];
      keloBody.rotation.x = weldRig.lean += (0.06 - weldRig.lean) * Math.min(1, 3 * dt);
      if (!pose.started) { // (both arms set off from where they were drawn)
        pose.started = true; const dp = weldRig.drawnPalm;
        if (dp && dp.bent && performance.now() - dp.t < 500) {
          if (dp.bent[o]) weldRig.ik[o] = dp.bent[o].slice();
          if (dp.local) { keloGroup.updateMatrixWorld(true); const from = keloBody.localToWorld(dp.local[h].clone()); from.userData = 'palm'; weldRig.hand[h] = from; if (!weldRig.ik[h] && dp.bent[h]) weldRig.ik[h] = dp.bent[h].slice(); }
        }
      }
      weldCarryArm(o, dt, [T[0], T[1] * s, T[2], T[3] * s]);
      weldRig.turnWant = { [h]: s * WELD_GLOVE.across };
      weldGloveHand(o).userData.grip = pose.gripWorn; weldGloveHand(h).userData.grip = pose.gripHold;
      let at = null; try { at = pose.target(new THREE.Vector3()); } catch (e) { return; }
      pose.err = weldMoveHand(h, at, h === 'left' ? weldLeftPalm : weldRightPalm); pose.there = weldHandArrived(h, at);
      pose.gap = weldRig.hand[h] ? weldRig.hand[h].distanceTo(at) : 0;
      const look = weldPalmWorld(_wglA, weldGloveHand(o)), dx = look.x - state.botPos.x, dz = look.z - state.botPos.z, yaw = Math.atan2(dx, dz) - keloGroup.rotation.y;
      keloHead.rotation.set(0.42, Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(yaw), Math.cos(yaw)))) * 0.6, 0);
    }
// k from 0 to 1 over ms, once a frame
async function weldGloveTween(ms, fn) {
      const ran = keloClock(); ms *= WG_PACE;
      for (;;) { const k = Math.min(1, ran() / ms); fn(k); if (k >= 1) return; await keloNextFrame(); }
    }
// Up from v to want, at most as fast as leather falls into place (a slow frame never makes it jump)
const wgToward = (v, want) => Math.max(v, Math.min(want, v + 2.6 * Math.min(0.05, typeof keloAnim !== 'undefined' && keloAnim.dt > 0 ? keloAnim.dt : 1 / 60)));
async function weldGloveWait(pose, ms) { const t0 = Date.now(); while (!pose.there && Date.now() - t0 < ms) await keloNextFrame(); }

async function weldGloveOn(side, set = weldGloves) {
      const g = set[side], h = side === 'left' ? 'right' : 'left';
      if (!g || g.at === 'on') return;
      Object.assign(g, { seq: (g.seq || 0) + 1, grab: 'cuff', by: null, sl: 0, lie: 1, d: g.W.over, hold: 0 });
      // by the cuff, off the welder
      const pick = await weldReach(v => weldGloveLyingAt(g, g.W.grab, v), 250, { side: h, grip: 0.12, keep: true });
      g.at = 'held'; g.by = h; g.tail = null;
      await weldGloveTween(220, k => { pick.grip = 0.12 + 0.75 * k; g.hold = wgStep(k); });
      await weldGloveOver(g, h, side === 'right');
    }
// Up in front of him, hanging from his fist h, its cuff brought to the fingertips of his other hand and pulled over it
async function weldGloveOver(g, h, last) {
      const side = g.side, over = g.W.over, l0 = g.lie;
      const pose = weldRig.pose = { kind: 'glove', worn: side, hold: h, arm: 'on', target: v => weldGloveHoldAt(g, g.d, v), gripWorn: 0.05, gripHold: 0.87, there: false };
      const lifted = weldGloveTween(1000, k => { g.lie = l0 * (1 - wgStep(k)); });
      const t0 = Date.now();
      while (!pose.there && Date.now() - t0 < 5000) { g.sl = wgToward(g.sl, (1 - g.lie) * wgStep(1 - (pose.gap ?? 9) / 0.3)); await keloNextFrame(); }
      await lifted; { const s0 = g.sl; if (s0 < 1) await weldGloveTween(120 + 330 * (1 - s0), k => { g.sl = wgLerp(s0, 1, wgStep(k)); }); }
      // over his fingers and down past the wrist: quick over the hand, slower as each finger finds its place
      await weldGloveTween(1500, k => { const q = k < 0.6 ? 0.8 * wgStep(k / 0.6 * 0.75) / wgStep(0.75) : 0.8 + 0.2 * wgStep((k - 0.6) / 0.4); g.d = over * (1 - q); });
      await weldGloveWait(pose, 1500);
      // a tug at the cuff, and his fingers worked in
      await weldGloveTween(420, k => { g.d = 0.014 * Math.sin(k * Math.PI); pose.gripWorn = 0.05 + 0.6 * k; });
      g.at = 'on'; g.d = 0;
      await weldGloveTween(260, k => { g.hold = 1 - wgStep(k); pose.gripHold = 0.87 - 0.6 * k; pose.gripWorn = 0.65 + 0.3 * k; });
      g.by = null; g.sl = 0;
      await weldGloveTween(240, k => { pose.gripWorn = 0.95 - 0.65 * k; });
      if (weldRig.pose === pose && last) { weldRig.pose = null; await weldWait(200); }   // (after the left one he goes straight on to the other)
    }
async function weldGloveOff(side, set = weldGloves) {
      const g = set[side], h = side === 'left' ? 'right' : 'left';
      if (!g || g.at !== 'on') return;
      Object.assign(g, { seq: (g.seq || 0) + 1, grab: 'tips', by: null, sl: 1, lie: 0, d: 0, hold: 0 });
      const pose = weldRig.pose = { kind: 'glove', worn: side, hold: h, arm: 'off', target: v => weldGloveHoldAt(g, g.d, v), gripWorn: 0.05, gripHold: 0.15, there: false };
      await weldWait(200); await weldGloveWait(pose, 4000);
      // by the fingertips, and off over his hand
      g.by = h; g.at = 'held'; g.tail = null;
      await weldGloveTween(1500, k => { const q = Math.min(1, k / 0.13); g.hold = wgStep(q); pose.gripHold = 0.15 + 0.72 * q; g.d = g.W.over * wgStep(k); });
      await weldGloveWait(pose, 1500);
      await weldGloveTween(700, k => { g.sl = 1 - wgStep(k); });
      // laid back on the welder: the cuff comes down first, then he lets the fingers go
      const lay = weldReach(v => weldGloveLyingAt(g, g.W.pull, v).add(_wglB.set(0, 0.012, 0)), 300, { side: h, grip: 0.87, keep: true });
      const down = weldRig.pose, t0 = Date.now();
      while (down && !down.there && Date.now() - t0 < 5000) { const at = weldRig.hand[h]; if (at) g.lie = wgToward(g.lie, wgStep(1 - at.distanceTo(weldGloveLyingAt(g, g.W.pull)) / 0.38)); await keloNextFrame(); }
      await lay; { const l0 = g.lie; if (l0 < 1) await weldGloveTween(100 + 500 * (1 - l0), k => { g.lie = wgLerp(l0, 1, wgStep(k)); }); }
      await weldGloveTween(240, k => { g.hold = 1 - wgStep(k); if (down) down.grip = 0.87 - 0.7 * k; });
      g.at = 'cart'; g.by = null; g.key = '';
      if (weldRig.pose === down && side === 'left') { weldRig.pose = null; await weldWait(150); }
    }
// Both, one after the other: the second with the hand that already has its glove
async function weldGlovesOn(set = weldGloves) {
      set.busy = true;
      try { await weldGloveOn('left', set); await weldGloveOn('right', set); } finally { set.busy = false; }
    }
async function weldGlovesOff(set = weldGloves) {
      set.busy = true;
      try { await weldGloveOff('right', set); await weldGloveOff('left', set); } finally { set.busy = false; }
    }
// Each glove where the saved setup says it is (a job cut short, a reload): both lie on the welder, or both are on him
function weldGlovesSettle(where, set = weldGloves) {
      ['left', 'right'].forEach(k => { const g = set[k]; if (g) Object.assign(g, { at: where === 'hands' ? 'on' : 'cart', by: null, sl: 0, lie: where === 'hands' ? 0 : 1, d: 0, hold: 0, key: '' }); });
    }
