// Kelo-bot-1 — js/weldhood.js
// Loaded after weldlook.js. His welding hood (BUG-237): one real thing (assets/models/workshop/weld-hood.glb, tools/blender/workshop/
// weld_hood.py), at real size for his own head: a headgear that stays on his head and a shell that swings on the two knobs of it. It hangs by its
// crown strap on a hook on the column beside the welder. He takes it by the chin guard, turns it in his hand, puts it on brow first and
// draws the band down behind; the same way back. Also the fume arm over the table (weld-extractor.glb).
// In every hood group: userData.gear, .shell (turned by weldHoodTip), .lens, .marks; the group's origin is the axis of the knobs.
const WELD_HOOD = {
  up: -1.75, tilt: 0.20,                  // the shell tipped up on his head (radians); how it hangs, a little nose down
  ear: 0.3,                               // the knobs' axis over his head's joint (units)
  hook: { x: 3.10, y: 2.38, z: -1.69 },   // on the column's face (studio-local, units)
  box: [0.60, 0.53, 0.45],                // its size (m), until the file is there
  // the turn in his hand (shares of that step): when it yaws, tips, goes to his brow, out to his side and back; how far aside, ahead and down (units)
  turn: { yaw: [0.05, 0.6], nod: [0.5, 0.95], go: [0.3, 1], out: [0, 0.35], back: [0.7, 1], side: 0.36, ahead: 0.08 },
  // the same on the biggest heads of js/skins.js (Lightning Bot's hood is 1.5 to 1.7 times his own, his arms are not): he stands upright (and further back with a snout, weldHoodBack),
  // holds it by its side, and lifts it on by the rims beside his cheeks. In between by size (weldHoodBig).
  // Found by a search over all of these in the game: at most 10 to 12 cm into the outline of Lightning Bot's and the Dragon's heads, his palms within 18 cm of it (before: 29 and 24)
  big: { from: 0.1, to: 0.6, spot: 0.08, front: 0.555, come: 0.022, pitch: 0.895, before: 0.179, low: -0.047, lift: 0.077, lean: 0.035, hold: [-0.088, -0.177, 0.114], rim: [0.229, -0.166, 0.044],
    turn: { yaw: [0.071, 0.527], nod: [0.557, 0.961], go: [0.256, 0.863], out: [0, 0.346], back: [0.644, 1], side: 0.498, ahead: -0.069 } },
  crown: 1.33                             // where the shell's back edge is over the knobs with the shell down (radians from straight ahead)
};
const WELD_EXTRACTOR = { x: -0.80, y: 3.05, z: -1.69 };
const _whA = new THREE.Vector3(), _whB = new THREE.Vector3(), _whC = new THREE.Vector3(), _whQ = new THREE.Quaternion(), _whQ2 = new THREE.Quaternion(), _whE = new THREE.Euler(0, 0, 0, 'YXZ'), _whM = new THREE.Matrix4();

// A node of the file, its own copy at 1.6 units a metre (null until it is loaded)
function weldHoodPart(name, file = 'weld-hood') {
      const rec = typeof wshGlb === 'function' ? wshGlb(file) : null, o = rec && rec.scene && rec.scene.getObjectByName(name);
      if (!o) return null;
      const c = o.clone(true); c.position.set(0, 0, 0); c.scale.setScalar(WELD_U);
      c.traverse(q => { if (q.userData) delete q.userData.name; if (q.isMesh) { q.castShadow = !/gear|lens/.test(q.name) && !/gear/.test((q.parent || {}).name || ''); q.receiveShadow = true; q.userData.sharedGeometry = true; q.userData.realModel = true; q.material.userData.keepLook = true; if (q.material.transparent) Object.assign(q.material, { side: THREE.FrontSide, forceSinglePass: true, depthWrite: false }); } });   // (its own finish: by the word "lens" in the item's name js/materials.js made all of it glass, the one on his head too. A clear visor is a closed wall: drawn from outside, once; from both sides it was drawn twice and its shader looked up anew each time, 0.4 ms a frame)
      weldHoodCheap(c, name);
      return c;
    }
// The same thing in fewer draws: plain parts as one (js/weldlook.js weldJoinPlain), one coarse shadow each for what turns by itself
const WELD_SHADOW_CELL = { weld_hood: 0.030, face_shield: 0.030, hood_hook: 0.012, weld_extractor: 0.030, bench_vise: 0.016, angle_grinder: 0.014, spray_can: 0.012 };
function weldHoodCheap(c, name) {
      const cell = WELD_SHADOW_CELL[name]; if (!cell || typeof weldJoinPlain !== 'function') return;
      const all = []; c.traverse(o => { if (!o.isMesh) all.push(o); }); all.forEach(o => { if (o.children.length > 1) weldJoinPlain(o, name + '/' + o.name); });
      weldShadowOf((name === 'weld_hood' || name === 'face_shield') && c.getObjectByName('hood_shell') || c, name, cell);
    }
// then(part) now, or as soon as the file is there
function weldHoodWhen(name, then, file = 'weld-hood') {
      const p = weldHoodPart(name, file); if (p) { then(p); return; }
      const rec = typeof wshGlb === 'function' ? wshGlb(file) : null; if (rec && rec.promise) rec.promise.then(() => { const q = weldHoodPart(name, file); if (q) then(q); });
    }
// The hood, shell down. Before its file is there: nothing to see, but its size is known (the shelves measure what they are given)
function buildWeldHoodModel(kind = 'hood') {   // (or a face shield, js/facegear.js FACE_GEAR)
      const K = kind === 'hood' ? { file: 'weld-hood', node: 'weld_hood' } : FACE_GEAR[kind];
      const g = new THREE.Group(), [w, h, d] = WELD_HOOD.box; g.name = 'weldHood';
      const size = new THREE.Mesh(new THREE.BoxGeometry(w * WELD_U, h * WELD_U, d * WELD_U)); size.position.set(0, -0.01, 0.06); size.visible = false; g.add(size);
      Object.assign(g.userData, { gear: null, shell: null, lens: null, marks: null, tip: 0, fit: [1, 1, 1] });
      weldHoodWhen(K.node, c => {
        const u = g.userData, find = n => c.getObjectByName(n); g.remove(size); g.add(c);
        u.gear = find('hood_gear'); u.shell = find('hood_shell'); u.lens = find('hood_lens'); u.lens.material = u.lens.material.clone();
        u.marks = { l: find('hood_grip_l'), r: find('hood_grip_r'), strap: find('hood_strap_mark'), pad: find('hood_pad_mark') };
        weldHoodFit(g, u.fit); weldHoodTip(g, u.tip); if (weldRig.built && weldRig.parts.hoodOnHook === g) syncWeldRig();
      }, K.file);
      return g;
    }
// The shell swung on its knobs: 0 down before his face, WELD_HOOD.up out of the way
function weldHoodTip(g, a) { g.userData.tip = a; if (g.userData.shell) g.userData.shell.rotation.x = a; }
// How far a hood is on its way from his own size (0) to the biggest (1)
function weldHoodBig(g) { const B = WELD_HOOD.big, k = g.userData.fit || [1, 1, 1], t = Math.max(0, Math.min(1, (Math.max(...k) - 1 - B.from) / (B.to - B.from))); return t * t * (3 - 2 * t); }
const weldHoodMix = (a, b, w) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * w) : a + (b - a) * w);
// Where he stands for the hook: further back with a snout (the Dragon's stood 20 cm in the hood while it still hung).
// The head as it is drawn, looked at when he is on his way there
const weldHoodStand = { at: -1e9, back: 0 };
function weldHoodBack() {
      const S = weldHoodStand, now = performance.now(), g = weldRig.parts && weldRig.parts.hoodOnHook; if (now - S.at < 2000 || !g || typeof keloHead === 'undefined' || !keloHead) return S.back;
      S.at = now; const w = weldHoodBig(g); if (w <= 0) return S.back = 0;
      keloHead.updateWorldMatrix(true, true); const inv = _whM.copy(keloHead.matrixWorld).invert().clone(), m = new THREE.Matrix4(); let z = 0;
      const look = o => { if (o === weldRig.hood || o === keloAntenna || !o.visible) return; const P = o.isMesh && o.geometry && o.geometry.attributes.position; if (P) { m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) z = Math.max(z, _whA.fromBufferAttribute(P, i).applyMatrix4(m).z); } o.children.forEach(look); };
      look(keloHead); return S.back = w * (WELD_HOOD.big.spot + 0.8 * Math.max(0, z - WELD_HOOD.big.front));
    }
Object.defineProperty(WELD_HOOD_SPOT, 'z', { get: () => WELD_HOOD_SPOT.own - weldHoodBack() * Math.cos(WELD_HOOD_SPOT.face), enumerable: true });
// Another head (js/skins.js): so much wider, higher and deeper than his own. Gear and shell each on its own axes, so the shell stays the same shape as it swings
function weldHoodFit(g, k) { const u = g.userData; u.fit = k; [u.gear, u.shell].forEach(o => { if (o) o.scale.set(...k); }); }
function weldHoodFitAll(k = [1, 1, 1]) { [weldRig.hood, weldRig.parts && weldRig.parts.hoodOnHook].forEach(g => { if (g) weldHoodFit(g, k); }); }

// The one on his head
function ensureWeldHood() {
      if (weldRig.hood || typeof keloHead === 'undefined' || !keloHead) return;
      const g = buildWeldHoodModel(); g.position.set(0, WELD_HOOD.ear, 0); g.visible = false; weldHoodTip(g, weldRig.hoodAngle);
      if (weldRig.parts && weldRig.parts.hoodOnHook) weldHoodFit(g, weldRig.parts.hoodOnHook.userData.fit);
      keloHead.add(g); weldRig.hood = g;
    }

// --- The hook, the fume arm (from js/weldstudio.js) --------------------------------------------------------------------------------
function weldStudioFixtures(g, post, glow) {
      const put = (name, file, at) => { const h = new THREE.Group(); h.name = name; h.position.set(at.x, at.y, at.z); g.add(h); weldHoodWhen(name, c => { c.traverse(o => { if (o.isMesh && o.material.name === 'extractor_lamp' && glow) { o.material = glow; o.castShadow = false; } }); h.add(c); }, file); return h; };
      put('hood_hook', 'weld-hood', WELD_HOOD.hook); put('weld_extractor', 'weld-extractor', WELD_EXTRACTOR);
      // (outside the Workshop there are no columns to hold them)
      if (post) [[WELD_HOOD.hook, 3.1], [WELD_EXTRACTOR, 5.5]].forEach(([p, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, 0.2), post); m.position.set(p.x, h / 2, p.z - 0.1); m.castShadow = true; g.add(m); });
    }
// Where the strap lies on the hook (world)
const weldHookRest = out => weldRig.away ? out.copy(weldRig.away.hook) : weldLocal(WELD_HOOD.hook.x, WELD_HOOD.hook.y, WELD_HOOD.hook.z + 0.335 * WELD_U, out);
// A mark of the hood in the hood's own space (units, shell tipped by tip): what the file says, or its measure
const WELD_HOOD_MARK = { strap: [0, 0.1893, 0.076], pad: [0, 0.1347, 0.1689], l: [-0.085, -0.2679, 0.1332], r: [0.085, -0.2679, 0.1332], m: [0, -0.2679, 0.1332] };
function weldHoodMark(g, n, tip, out) {
      const k = g.userData.fit, w = n === 'strap' || n === 'pad' ? 0 : weldHoodBig(g), B = WELD_HOOD.big; let m = WELD_HOOD_MARK[n]; if (w > 0) m = weldHoodMix(m, n === 'm' ? B.hold : [n === 'l' ? -B.rim[0] : B.rim[0], B.rim[1], B.rim[2]], w);
      out.set(m[0] * k[0], m[1] * k[1], m[2] * k[2]).multiplyScalar(WELD_U);
      return n === 'strap' || n === 'pad' ? out : out.applyAxisAngle(_whC.set(1, 0, 0), tip);
    }

// --- On and off his head --------------------------------------------------------------------------------------------------------------
// s goes from 0 (on the hook) to 5 (on his head, the shell up). Each step: where a mark of it is (world), how it is turned, how far the shell is tipped.
const weldHoodMove = { on: false, s: 0, dir: 1, waits: 0, still: 0 };   // (still: how far his head has come to rest for it)
const WELD_HOOD_STEPS = [0.45, 0.35, 1.50, 0.60, 0.95];   // (seconds: off the hook; toward him; turned in his hand; to his brow; down behind)
const _whKey = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), tip: 0, yaw: 0, pitch: 0 });
const _whK = [_whKey(), _whKey()], _whOut = _whKey();
// step i (0..5) as the place of the knobs' axis, its turn and its tip
function weldHoodKey(g, i, k) {
      const face = keloGroup.rotation.y, back = Math.PI + (weldRig.away ? weldRig.away.face : WELD_HOOD_SPOT.face), w = weldHoodBig(g), B = WELD_HOOD.big;
      if (i <= 2) {
        k.yaw = back; k.pitch = WELD_HOOD.tilt; k.tip = 0; k.q.setFromEuler(_whE.set(k.pitch, k.yaw, 0));
        k.p.copy(weldHookRest(_whA)).sub(weldHoodMark(g, 'strap', 0, _whB).applyQuaternion(k.q));
        if (i >= 1) k.p.y += 0.075;
        if (i === 2) { k.p.y -= 0.17; k.p.addScaledVector(_whA.set(Math.sin(back), 0, Math.cos(back)), weldHoodMix(0.09, B.come, w)); }
        return k;
      }
      // (before his brow, upside round it: the headgear tipped forward out of the shell, the band's back high)
      const f = i === 5 ? 0 : 1; k.yaw = face; k.pitch = weldHoodMix(1.25, B.pitch, w) * f; k.tip = WELD_HOOD.up;
      keloHead.getWorldQuaternion(_whQ); k.q.copy(_whQ).multiply(_whQ2.setFromAxisAngle(_whA.set(1, 0, 0), k.pitch));
      const pad = keloHead.localToWorld(weldHoodMark(g, 'pad', 0, _whA).add(_whB.set(0, WELD_HOOD.ear, 0)).add(_whC.set(0, i === 3 ? weldHoodMix(-0.10, B.low, w) : 0.004 * f, i === 3 ? weldHoodMix(0.21, B.before, w) : 0.012 * f)));
      k.p.copy(pad).sub(weldHoodMark(g, 'pad', 0, _whB).applyQuaternion(k.q));
      return k;
    }
function weldHoodAt(g, s, out) {
      const i = Math.min(4, Math.floor(s)), t = s - i, u = t * t * (3 - 2 * t), a = weldHoodKey(g, i, _whK[0]), b = weldHoodKey(g, i + 1, _whK[1]);
      out.tip = a.tip + (b.tip - a.tip) * u;
      if (i === 2) { // turned about his hand at the chin guard, out beside him: the hood swings round it clear of his face
        const from = weldHoodMark(g, 'm', a.tip, _whA).applyQuaternion(a.q).add(a.p).clone(), to = weldHoodMark(g, 'm', b.tip, _whA).applyQuaternion(b.q).add(b.p).clone(), w = weldHoodBig(g), T = w > 0 ? Object.fromEntries(Object.entries(WELD_HOOD.turn).map(([n, v]) => [n, weldHoodMix(v, WELD_HOOD.big.turn[n], w)])) : WELD_HOOD.turn, e = (x0, x1) => { const v = Math.max(0, Math.min(1, (t - x0) / (x1 - x0))); return v * v * (3 - 2 * v); };
        let d = b.yaw - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (d < 0) d += Math.PI * 2;
        const y = e(...T.yaw), n = e(...T.nod), side = e(...T.out) - e(...T.back), sn = Math.sin(b.yaw), cs = Math.cos(b.yaw); out.tip = a.tip + (b.tip - a.tip) * n;
        out.q.setFromEuler(_whE.set(a.pitch + (b.pitch - a.pitch) * n, a.yaw + d * y, 0));
        from.lerp(to, e(...T.go)); from.x += cs * T.side * side + sn * T.ahead * side; from.z += -sn * T.side * side + cs * T.ahead * side;
        out.p.copy(from).sub(weldHoodMark(g, 'm', out.tip, _whB).applyQuaternion(out.q));
      } else if (i === 4) { // the brow pad stays where it is, the band comes down round behind
        out.q.copy(a.q).slerp(b.q, u); const pa = weldHoodMark(g, 'pad', 0, _whA).applyQuaternion(a.q).add(a.p).clone(), pb = weldHoodMark(g, 'pad', 0, _whA).applyQuaternion(b.q).add(b.p);
        out.p.copy(pa.lerp(pb, u)).sub(weldHoodMark(g, 'pad', 0, _whB).applyQuaternion(out.q)); out.p.y += weldHoodBig(g) * WELD_HOOD.big.lift * Math.sin(Math.PI * t);   // (over a bigger head in a higher bow)
      } else { out.q.copy(a.q).slerp(b.q, u); out.p.lerpVectors(a.p, b.p, u); }
      return out;
    }
// Where his hands hold it: one hand under the chin guard off the hook (his side of it) and through the turn, then both, a hand's width apart
function weldHoodGrip(side, out) {
      const g = weldRig.parts.hoodOnHook, two = Math.max(0, Math.min(1, (weldHoodMove.s - 2.75) / 0.25)), tip = g.userData.tip;
      weldHoodMark(g, side === 'left' ? 'l' : 'r', tip, out);
      if (side !== 'left') { const x = out.x; if (two < 1) out.lerp(weldHoodMark(g, 'm', tip, _whB), 1 - two); if (weldHoodMove.s < 2) out.x -= x * 0.7 * Math.min(1, 2 - weldHoodMove.s) * (1 - weldHoodBig(g)); }
      return g.localToWorld(out.add(_whC.set(0, -0.02, 0.02).applyAxisAngle(_whB.set(1, 0, 0), tip)));
    }
// His pose meanwhile (from poseKeloForWelding): upright, his eyes on it, his hands where it is
function weldHoodPose(pose, dt) {
      const M = weldHoodMove, s = M.s, w = weldRig.parts.hoodOnHook ? weldHoodBig(weldRig.parts.hoodOnHook) : 0, near = s < (w > 0 ? 2.45 : 1.4) ? weldHoodMix(0.17, WELD_HOOD.big.lean, w) : 0.03;
      keloBody.rotation.x = weldRig.lean += (near - weldRig.lean) * Math.min(1, 4 * dt);
      const dp = weldRig.drawnPalm;
      if (!pose.started) { pose.started = true; if (dp && dp.bent && performance.now() - dp.t < 500) ['right', 'left'].forEach(k => { if (dp.bent[k] && !weldRig.ik[k]) weldRig.ik[k] = dp.bent[k].slice(); }); }
      const at = weldHoodGrip('right', _weldWant); keloRightHand.userData.grip = 0.8; pose.err = weldMoveHand('right', at, weldRightPalm); pose.there = weldHandArrived('right', at);
      const both = s > 2.72; pose.thereL = false;
      if (both) { const l = weldHoodGrip('left', _weldD2); keloLeftHand.userData.grip = 0.8; pose.errL = weldMoveHand('left', l, weldLeftPalm); pose.thereL = weldHandArrived('left', l); } else weldArmEase('left', dt);
      const look = s < 3.4 ? 0.10 : 0; pose.look = (pose.look || 0) + (look - (pose.look || 0)) * Math.min(1, 5 * dt); keloHead.rotation.set(pose.look, 0, 0);
    }
// Every frame once his pose is drawn: the hood goes on its way, but never ahead of his hands
function weldHoodFrame(dt) {
      const M = weldHoodMove, g = weldRig.parts && weldRig.parts.hoodOnHook, W = weldRig.hood;
      // (his eyes on it: the glances about and at the lens come on top of his pose, and with his head up to 50 degrees aside the hood sprang 22 cm from his hands to before his brow)
      M.still += ((M.on ? 1 : 0) - M.still) * (1 - Math.exp(-6 * dt));
      if (M.still > 0.002 && keloHead) { const r = keloHead.rotation, k = 1 - M.still, look = weldRig.pose && weldRig.pose.look || 0; r.set(r.x * k + look * M.still, r.y * k, r.z * k); }
      if (M.on && g && keloHead) {
        keloGroup.updateMatrixWorld(true); const P = weldRig.pose, held = P && P.kind === 'hood';
        if (held && P.go) {
          const gap = side => weldHoodGrip(side, _whA).distanceTo(weldPalmWorld(_whB, side === 'left' ? keloLeftHand : keloRightHand)) / WELD_U;
          P.gap = gap('right'); P.gapL = M.s > 2.75 ? gap('left') : 0;
          const wait = P.gap > 0.10 || M.s >= 3 && M.dir > 0 && !P.thereL && P.gapL > 0.08 || M.s >= 4 && M.dir < 0 && P.gapL > 0.08;
          M.waits = wait ? M.waits + dt : 0;   // (out of his reach for good: it goes on, he is never left standing there)
          if (!wait || M.waits > 1.5) { const i = Math.max(0, Math.min(4, Math.floor(M.dir > 0 ? M.s : M.s - 1e-6))); M.s = Math.max(0, Math.min(5, M.s + M.dir * dt / WELD_HOOD_STEPS[i])); }
        }
        const T = weldHoodAt(g, M.s, _whOut); g.position.copy(T.p); g.quaternion.copy(T.q); weldHoodTip(g, T.tip); g.visible = !(P && P.worn) && !(M.s > 3.7 && state.cameraMode === 'eyes' && typeof eyeCam !== 'undefined' && eyeCam.on);
      }
      if (W) {
        const want = weldRig.hoodDown ? 0 : WELD_HOOD.up; weldRig.hoodAngle += (want - weldRig.hoodAngle) * (1 - Math.exp(-(weldRig.hoodDown ? 18 : 8) * dt)); weldHoodTip(W, weldRig.hoodAngle);
      }
      [W, g].forEach(h => { const l = h && h.userData.lens; if (!l || /clear/.test(l.material.name)) return; const dark = (weldRig.arc || (typeof faceGear !== 'undefined' && faceGear.dark && weldRig.hoodAngle > -0.5)) && h === W; l.material.color.setHex(dark ? 0x060a07 : 0x3a7a50); });
      // His aerial is a spring: the shell's back edge lays it down behind it, and it stands up again
      if (typeof keloAntenna !== 'undefined' && keloAntenna) {
        let edge = -9; if (W && W.visible) edge = WELD_HOOD.crown - W.userData.tip; else if (M.on && M.s > 4) edge = WELD_HOOD.crown - g.userData.tip - 1.25 * (1 - (M.s - 4));
        const lie = Math.max(0, Math.min(1.85, (edge - 1.45) * 1.25)); if (lie > 0) keloAntenna.rotation.x -= lie;
      }
    }
// Put on (dir 1) or hung up (dir -1). True when it is there
async function weldHoodCarry(dir) {
      const P = weldRig.parts, s = typeof faceGear !== 'undefined' && faceGear.moving ? {} : weldSetupState(), g = P.hoodOnHook, M = weldHoodMove;   // (js/facegear.js: another one, the Studio's hangs where it hung)
      if (!g || !keloHead) return false;
      Object.assign(M, { on: true, dir, s: dir > 0 ? 0 : 5, waits: 0 });
      if (dir < 0) { weldRig.hoodDown = false; for (let i = 0; i < 40 && Math.abs(weldRig.hoodAngle - WELD_HOOD.up) > 0.02; i++) await weldWait(50); }
      const pose = weldRig.pose = { kind: 'hood', go: false, there: false }; let t = 0;
      const until = async (ok, ms) => { for (t = 0; t < ms && weldRig.pose === pose && !ok(); t += 50) await weldWait(50); return weldRig.pose === pose; };
      pose.worn = dir < 0;
      const done = await until(() => pose.there && (dir > 0 || pose.thereL), 4000);
      if (dir < 0) { pose.worn = false; s.hoodAt = 'cart'; if (weldRig.hood) weldRig.hood.visible = false; }
      if (done) { pose.go = true; await until(() => M.s === (dir > 0 ? 5 : 0), 14000); }
      M.s = dir > 0 ? 5 : 0; M.on = false; if (weldRig.pose === pose) weldRig.pose = null;
      if (dir > 0) { s.hoodAt = 'head'; weldRig.hoodAngle = WELD_HOOD.up; weldRig.hoodDown = false; }
      syncWeldRig(); return true;
    }
// Hung (from syncWeldRig): by its strap on the hook, a little nose down
function weldHoodHang(g) { if (weldHoodMove.on || typeof keloGroup === 'undefined' || !keloGroup) return; const T = weldHoodKey(g, 0, _whOut); g.position.copy(T.p); g.quaternion.copy(T.q); weldHoodTip(g, 0); }
