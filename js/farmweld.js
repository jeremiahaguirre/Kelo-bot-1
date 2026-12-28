// Kelo-bot-1 — js/farmweld.js
// Loaded after farmsnow.js. He welds in the machine shed (Jeremiah: the farm's buildings as detailed as the big barn): the barn gate's strap hinge has
// cracked along its barrel. He takes it from the bench to the steel table, pulls his hood on from its hook on the wall and the gloves from the table,
// tacks it, runs the bead with the shed's own MIG welder, hangs the lot up again and lays the hinge back.
// All of the welding is the Welding Studio's own (js/welding.js, weldlook.js, weldhood.js, weldgloves.js): weldRig.away says where its table stands
// meanwhile. The Studio's own things stay where they are, and its saved setup is given back as it was.
const FARM_WELD = {
  seam: { x: 13.43, z: -4.7, half: 0.058 }, top: 0.89, table: [13.35, 14.15, -5.35, -4.05],                 // metres in the shed; the steel's top
  stand: [13.02, -4.6], gloves: { at: [13.02, -5.08], lie: [13.56, -5.1] },
  round: [12.9, -5.95], hook: { at: [13.97, -6.05], x: 14.84, y: 1.49, z: -6.05 }, bench: { at: [8.12, -6.45], lie: [8.04, 0.922, -7.08] },
  socket: [14.07, 0.29, -6.9], beadMs: 26000, steady: [0.17, 0.585],
  gunRest: { x: -0.4, z: 0.66 }   // (the torch, in the Studio table's units: before his right arm. On his left, as the Studio's lies, his cuff went 10 cm through his chest on the way)
};
const farmWeld = { t: 0, on: false, hinge: null, crack: null, bead: null, hood: null, hook: null, gloves: null, held: false, of: null, asked: 0, keep: false };
// Hood, gloves and machine are the corner's own; its gas and wire are the Welding Studio's, the same bottle and spool (js/itemuse.js): one weld's worth a time, and what is out is asked for at the Post Office as there
const farmWeldPlan = () => ({ process: 'mig', metal: 'steel', key: 'weld_mig', info: WELD_PROCESSES.mig, consumables: WELD_CONSUMABLES.mig.steel });
const farmWeldStocked = () => WELD_CONSUMABLES.mig.steel.every(m => hasItem(m.re));
const farmWeldOffer = () => farmWeldStocked() || !(Date.now() - farmWeld.asked < 30 * 60000);   // (not read up on it yet, or out of steel and wire: he sees to that once, and again after half an hour. Every few minutes his farm's task said "waiting for a better moment")
function farmWeldPlace() { return Boolean(farmShedOpen() && farmShedCorner() && farmGlbScene('shedIn') && typeof weldRig !== 'undefined' && weldRig.built); }
function farmWeldAway() {
      const W = FARM_WELD, f = farmInFlip('shed'), U = FARM_U, face = Math.atan2(f, 0), rot = face - Math.PI, seam = farmShedV(W.seam.x, W.top, W.seam.z);
      // (the Studio's joint is 0.6 units before its table's middle, 0.16 to his left: laid on the shed's seam)
      const c = Math.cos(rot), n = Math.sin(rot), lx = -0.16, lz = 0.6, a = farmShedV(W.table[0], W.top, W.table[2]), b = farmShedV(W.table[1], W.top, W.table[3]), floor = farmShedV(0, 0, 0).y, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
      return { x: seam.x - lx * c - lz * n, z: seam.z + lx * n - lz * c, gy: seam.y - WELD_TOP, rot, face, hook: farmShedV(W.hook.x, W.hook.y, W.hook.z).add(new THREE.Vector3(-f * 0.335 * WELD_U, 0, 0)), table: [x0, x1, z0, z1, seam.y], gunRest: W.gunRest, under: (x, z) => (x > x0 && x < x1 && z > z0 && z < z1 ? seam.y : floor), socket: farmShedV(...W.socket) };
    }
// The rig's things while he welds here (from syncWeldRig): the torch and its lead, the hood, the gloves. All else of it stays in the Studio
function farmWeldSync() {
      const A = weldRig.away, P = weldRig.parts, C = weldRig.cables, s = weldSetupState(); weldToolsLoad(); weldToolInHand(); weldRodsShow();
      const tool = WELD_TOOL[weldProcessNowOn()]; if (weldTool.src && P.gun.userData.weldTool !== tool && !weldRig.holdingGun) { const n = weldToolMake(tool); if (n) { weldRig.group.remove(P.gun); weldRig.group.add(n); P.gun = n; } }
      if (!weldRig.holdingGun) { const R = A.gunRest; weldLocal(R.x, WELD_GUN_REST.y + (WELD_GUN_LIES[P.gun.userData.weldTool] || 0.02), R.z, P.gun.position); P.gun.quaternion.setFromEuler(new THREE.Euler(0, Math.PI, Math.PI / 2, 'YXZ')).premultiply(new THREE.Quaternion().setFromAxisAngle(farmPackQ.up, A.rot)); }
      P.gun.visible = !weldRig.holdingGun; P.gunCoil.visible = false;
      C.gun.a = v => v.copy(A.socket); C.gun.aDir.set(0, 0, 1);
      C.gun.b = v => { const n = weldRig.holdingGun ? weldTool.node : P.gun, b = n && n.getObjectByName('back'); if (!b) return keloWeldTorchGroup.localToWorld(v.set(0, 0.11, -0.22)); C.gun.bDir.set(0, 0, -1).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())); return b.getWorldPosition(v); };
      if (!weldHoodMove.on) { P.hoodOnHook.visible = s.hoodAt === 'cart'; weldHoodHang(P.hoodOnHook); }
      ensureWeldHood(); if (weldRig.hood) weldRig.hood.visible = s.hoodAt === 'head';
      weldGlovesLoad(); if (!weldGloves.busy && weldGloves.left && (weldGloves.left.at === 'on') !== (s.glovesAt === 'hands')) weldGlovesSettle(s.glovesAt);
      Object.values(C).forEach(c => { c.key = ''; });
    }
function farmWeldGloveRests() { const [x, z] = FARM_WELD.gloves.lie, o = farmShedV(x, FARM_WELD.top, z); o.y += 0.004; ['left', 'right'].forEach(k => { if (weldGloves[k]) { weldGloves[k].rest = { o, yaw: weldRig.away.rot }; weldGloves[k].tail = null; weldGloves[k].key = ''; } }); }
// What hangs and lies there between two welds: a hood on its hook, the gloves on the table (as the rig's own lie there), the torch on the table, the hinge on the bench while it waits
function farmWeldFrame(now) {
      const C = farmWeld; if (now - C.t < 500 && now >= C.t) return; C.t = now; if (typeof farmGroup === 'undefined' || !farmGroup || !farmSite() || !farmWeldPlace()) return;
      const g = farmShedMade(), show = Boolean(farmShed.drawn); if (C.of !== g && C.hook) { [C.hook, C.hood, C.hinge, C.gloves, C.gun].forEach(o => { if (o) o.removeFromParent(); }); Object.assign(C, { hook: null, hood: null, hinge: null, gloves: null, gun: null }); } C.of = g;
      if (show && !C.hook) farmWeldMake(); if (!C.hook) return; if (show && !C.gloves && !C.on) farmWeldGlovesMake();
      C.hook.visible = show; C.hood.visible = show && !C.on; if (C.gun) C.gun.visible = show && !C.on; if (C.gloves) C.gloves.visible = show && !C.on && camera.position.distanceTo(C.hinge.position) < 12 * FARM_U;
      const due = Math.floor(farmDayNow()) - (farmShedLog().weld ?? 1e9) >= FARM_SHED.days.weld; if (C.keep && !C.on) { const L = farmInLocal('shed', state.botPos, {}); if (!show || Math.hypot(L.x - FARM_WELD.bench.at[0], L.z - FARM_WELD.bench.at[1]) > 12) C.keep = false; }   // (mended it lies there till he has gone: it went from under his hands)
      if (!C.on) C.hinge.visible = show && (due || C.keep) && camera.position.distanceTo(C.hinge.position) < 12 * FARM_U;   // (a hand's length on the bench: across the hall it is a few dots, and 4 draws)
    }
// Is it of the welding corner? The table is part of the shed and never fades before the lens; the hinge, the torch's collar and the hood did, one by one
function farmWeldOwns(o) {
      const C = farmWeld, rig = typeof weldRig !== 'undefined' && weldRig.away ? weldRig.group : null;
      for (let p = o; p; p = p.parent) if (p === C.hinge || p === C.hook || p === C.hood || p === C.gloves || p === C.gun || (rig && p === rig) || (rig && /^weldGlove/.test(p.name))) return true;
      return false;
    }
// What only hangs or lies there, drawn in as few goes as it has materials: hook, hood, torch and gloves were 18 draws for a corner he works in every 18 days. (Its parts without a picture of their own are one material, their colours in the points)
function farmWeldStill(name, from) {
      const by = new Map(), G = new THREE.Group(); G.name = name;
      for (const o of from) { o.updateWorldMatrix(true, true); o.traverse(m => { if (!m.isMesh || m.name === 'weldShadow') return; const M = m.material, q = m.geometry.attributes, plain = !M.map || m.geometry.attributes.position.count < 200, k = M.transparent ? M.uuid : plain ? 'plain' : [M.map.uuid, M.normalMap && M.normalMap.uuid, M.roughness, M.metalness, M.color.getHexString(), Boolean(q.color)].join(); if (!by.has(k)) by.set(k, { M, plain: plain && !M.transparent, L: [] }); by.get(k).L.push(m); }); }
      for (const { M, plain, L } of by.values()) {
        let n = 0; const g = L.map(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrixWorld); n += q.attributes.position.count; return q; }), out = new THREE.BufferGeometry(), names = ['position', 'normal', ...(plain ? ['color'] : ['uv', 'color'].filter(a => g.every(q => q.attributes[a])))];
        for (const a of names) { const size = plain && a === 'color' ? 3 : g[0].attributes[a].itemSize, A = new Float32Array(n * size); let o = 0; g.forEach((q, i) => { const c = q.attributes.position.count, s = q.attributes[a]; for (let j = 0; j < c; j++) for (let e = 0; e < size; e++) A[o++] = plain && a === 'color' ? L[i].material.color.toArray()[e] : s.array instanceof Float32Array && !s.isInterleavedBufferAttribute ? s.array[j * size + e] : s.getComponent(j, e); }); out.setAttribute(a, new THREE.BufferAttribute(A, size)); }
        let mat = M; if (plain) { mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }); mat.defines = { ...mat.defines, KELO_LINEAR_COLORS: '' }; }
        const m = new THREE.Mesh(out, mat); m.name = name; m.receiveShadow = true; Object.assign(m.userData, { castLocked: true, solidPass: 'the welding corner\'s own things' }); G.add(m);
      }
      scene.add(G); return G;
    }
function farmWeldMake() {
      const C = farmWeld, W = FARM_WELD, was = weldRig.away, own = o => { o.traverse(q => { if (q.isMesh) { q.castShadow = false; q.receiveShadow = true; Object.assign(q.userData, { castLocked: true, solidPass: 'the welding corner\'s own things' }); } }); scene.add(o); return o; };
      const hook = weldHoodPart('hood_hook'), hood = weldHoodPart('weld_hood') && buildWeldHoodModel(); if (!hook || !hood || !hood.userData.gear || !weldToolsLoad()) return;
      weldRig.away = farmWeldAway(); try {
        const A = weldRig.away; C.hook = own(new THREE.Group()); C.hook.name = 'farmWeld:hook'; C.hook.add(hook); C.hook.position.copy(farmShedV(W.hook.x, W.hook.y, W.hook.z)); C.hook.rotation.y = A.face + Math.PI; own(C.hook);
        C.hood = own(hood); C.hood.name = 'farmWeld:hood'; const T = weldHoodKey(hood, 0, _whOut); hood.position.copy(T.p); hood.quaternion.copy(T.q); weldHoodTip(hood, 0);
        const gun = weldToolMake(WELD_TOOL.mig); if (gun) { C.gun = own(gun); C.gun.name = 'farmWeld:gun'; const R = A.gunRest; weldLocal(R.x, WELD_GUN_REST.y + WELD_GUN_LIES.mig_gun, R.z, gun.position); gun.quaternion.setFromEuler(new THREE.Euler(0, Math.PI, Math.PI / 2, 'YXZ')).premultiply(new THREE.Quaternion().setFromAxisAngle(farmPackQ.up, A.rot)); }
        const live = [C.hook, C.hood, C.gun].filter(Boolean); C.hook = farmWeldStill('farmWeld:hook', [C.hook]); C.hood = farmWeldStill('farmWeld:hood and torch', [C.hood, C.gun].filter(Boolean)); C.gun = null; live.forEach(o => o.removeFromParent());
      } finally { weldRig.away = was; }
      C.hinge = farmShedPiece('hinge'); C.crack = farmShedPiece('hingecrack'); C.crack.scale.setScalar(1); C.hinge.add(C.crack); C.hinge.name = 'farmWeld:hinge'; scene.add(C.hinge); farmWeldLay();
    }
function farmWeldLay() { const o = farmWeld.hinge; farmShedV(...FARM_WELD.bench.lie, o.position); o.rotation.set(0, farmInFlip('shed') > 0 ? -Math.PI / 2 : Math.PI / 2, 0); }
// The gloves as they lie, one still thing for when nobody wears them: there from the beginning (they were only made in his first weld, and none lay on the table before it)
function farmWeldGlovesMake() {
      const C = farmWeld, E = typeof REAL_MODELS === 'undefined' ? null : REAL_MODELS.find(e => /welding-gloves/.test(e.file)); if (C.gloves || C.glovesAsked || !E || typeof THREE.GLTFLoader !== 'function') return; C.glovesAsked = true;
      loadRealModelFile(E).then(root => {
        C.glovesAsked = false; if (!root || C.gloves || !C.hook || !farmWeldPlace()) return; const set = { left: null, right: null, kind: 'farmWeld' }, home = new THREE.Group(), [x, z] = FARM_WELD.gloves.lie, o = farmShedV(x, FARM_WELD.top, z).clone(); o.y += 0.004; weldGlovesFrom(root, set, WELD_GLOVE, home);
        for (const k of ['left', 'right']) { set[k].rest = { o, yaw: farmWeldAway().rot }; weldGloveShape(set[k], 0.033); } home.updateMatrixWorld(true);
        C.gloves = farmWeldStill('farmWeld:gloves', [set.left.group, set.right.group]); C.gloves.visible = false; home.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); C.t = 0;
      }, () => {});   // (no file, no gloves: asked for no more)
    }
// To a place in the corner; between the hook and the table he goes round the table's end
async function farmWeldGo(at) {
      const L = farmInLocal('shed', state.botPos, {}), q = farmShedSpot(...at, 1, 0), off = () => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z);
      if (L.x > 12 && (L.z < -5.6) !== (at[1] < -5.6)) await keloGoTo(farmShedAt(...FARM_WELD.round));
      // (past the table's end a metre at a time: planned as a walk it was given up, or said to be done 0.8 m short, and he pulled his gloves on beside where they lay and welded a metre from the table)
      for (let i = 0; i < 4 && off() > 1 && off() < 3.4; i++) { const a = state.botPos, k = 1 / off(); if (!(await farmStepIn({ x: a.x + (q.x - a.x) * k, z: a.z + (q.z - a.z) * k }))) break; }
      return (await farmShedStand(q)) && off() < 0.15;
    }
// He stands there, turned to his work, and the rig has his arms from where they are drawn; fn(), and he is let go again
const FARM_WELD_LEFT = { left: true };
async function farmWeldAt(at, fn) {
      weldRig.active = false; weldRig.face = null; if (!(await farmWeldGo(at))) return false; clearKeloReach();
      await farmUntil(() => Math.max(keloAnim.lFold || 0, keloAnim.rFold || 0) < 0.06, 1200);   // (his arms, folded in front of him past the table's end, down first: reached for the torch from there, his cuff went 10 cm into his chest)
      Object.assign(weldRig, { active: true, at: null, face: keloGroup.rotation.y, pose: null, lean: 0.05 }); weldRig.hand.left = weldRig.hand.right = null; weldArmsAsDrawn(); ['left', 'right'].forEach(k => { weldRig.ik[k] = weldRig.drawnPalm.bent[k].slice(); });
      keloGroup.updateMatrixWorld(true); [['left', keloLeftHand, keloLeftArm, keloLeftElbow], ['right', keloRightHand, keloRightArm, keloRightElbow]].forEach(([k, h, a, e]) => { const p = weldPalmWorld(new THREE.Vector3(), h); p.userData = 'palm'; weldRig.hand[k] = p; weldRig.ik[k] = [a.rotation.x, a.rotation.z, e.rotation.x, a.rotation.y]; });
      const q = farmShedSpot(...at, 1, 0), stay = () => { if (Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) > 0.6 || state.riding) throw FARM_WELD_LEFT; };   // (called to something else: he stops there, or he walked off with the torch lit and his hood down)
      try { const ok = (await fn(stay)) !== false; stay(); return ok; } catch (e) { if (e !== FARM_WELD_LEFT) throw e; return false; } finally { weldRig.pose = null; if (!weldRig.holdingGun) { weldRig.active = false; weldRig.face = null; } }
    }
// The hinge between his hands on its way from one place to another (its own place and turn at both ends)
async function farmWeldMove(p1, q1, ms) {
      const o = farmWeld.hinge, p0 = o.position.clone(), q0 = o.quaternion.clone(), l = new THREE.Vector3(), r = new THREE.Vector3(); clearKeloReach();
      return farmPackWork(ms, t => { const k = farmLifeSmooth(Math.min(1, t / (ms - 150))); o.position.lerpVectors(p0, p1, k); o.position.y += Math.sin(Math.PI * k) * 0.08; o.quaternion.copy(q0).slerp(q1, k); return farmWeldGrips(l, r); });
    }
// The torch turned to its work above and beyond the seam, then down onto it: aimed at the seam at once, the wrist still turning, his elbow went back into his side
async function farmWeldAim() {
      const seam = weldRig.seam, c = keloClock(); let k = 1; weldRig.seam = (u, out) => { const o = seam(u, out); o.y += 0.16 * k; o.x += farmInFlip('shed') * 0.2 * k; return o; };
      weldRig.pose = { kind: 'weld', u: 0.04 }; try { while (c() < 1100) { k = 1 - farmLifeSmooth(Math.max(0, Math.min(1, (c() - 500) / 600))); await keloNextFrame(); } } finally { weldRig.seam = seam; }
    }
const FARM_WELD_GRIP = { l: [0.1, 0.01, -0.06], r: [0.1, 0.01, 0.06] };
function farmWeldGrips(l, r) { const o = farmWeld.hinge; o.updateMatrixWorld(true); l.set(...FARM_WELD_GRIP.l).applyMatrix4(o.matrixWorld); r.set(...FARM_WELD_GRIP.r).applyMatrix4(o.matrixWorld); const a = keloGroup.rotation.y, side = v => (v.x - keloGroup.position.x) * Math.cos(a) - (v.z - keloGroup.position.z) * Math.sin(a); return side(l) >= side(r) ? { l, r } : { l: r, r: l }; }
async function farmShedWeld() {
      const W = FARM_WELD, C = farmWeld, S = weldSetupState(); if (!farmWeldPlace()) return farmRouteWait('reaching the machine shed');
      const job = GROUND_JOBS.weld_mig; if (!groundworkReady('weld_mig', 'The cracked hinge of the barn gate', { job: { ...job, tools: [], materials: WELD_CONSUMABLES.mig.steel } })) { C.asked = Date.now(); return jobKnown('weld_mig') ? { type: 'supply', label: 'steel and wire for the farm\'s welder' } : { type: 'skill', label: 'reading up on welding at NetNode' }; }   // (he looks it up at NetNode first)
      farmSay('Going to weld the gate hinge', '🔥', 'The barn gate\'s hinge has cracked along its barrel. A short bead and it swings again.');
      if (!(await farmShedStand(farmShedSpot(...W.bench.at, 0, -1)))) return farmRouteWait('reaching the machine shed'); await farmUntil(() => Boolean(C.hook), 6000); if (!C.hook || !weldRigTake('farm')) return false;
      const Q = new THREE.Quaternion().setFromAxisAngle(farmPackQ.up, farmInFlip('shed') < 0 ? Math.PI : 0), p = new THREE.Vector3(), lie = farmShedV(W.seam.x - 0.0185, W.top, W.seam.z).clone(); let ok = false, plan = weldLastPlan || null, struck = false;
      try {
        C.on = true; S.awayWas = { hoodAt: S.hoodAt, glovesAt: S.glovesAt }; C.hinge.visible = true; C.crack.visible = true; if (C.bead) { C.bead.removeFromParent(); C.bead = null; }
        const bench = C.hinge.position.clone(), benchQ = C.hinge.quaternion.clone();
        if (!(await farmPackWork(700, () => farmWeldGrips(new THREE.Vector3(), new THREE.Vector3())))) return false;
        const carry = () => farmShedCarry(C.hinge, [0, 0.62, 0.3], [0, -Math.PI / 2, 0], FARM_WELD_GRIP.l, FARM_WELD_GRIP.r);
        carry(); farmSay('Taking the hinge to the welding table', '🔩', 'Cracked right along the barrel. That is what a winter of slamming does.'); if (!(await farmShedStand(farmShedSpot(...W.stand, 1, 0)))) return false;
        if (!(await farmWeldMove(lie, Q, 1100))) return false; clearKeloReach();
        // the Studio's rig, here
        weldLastPlan = farmWeldPlan();
        weldRig.away = farmWeldAway(); S.hoodAt = 'cart'; S.glovesAt = 'cart'; weldRig.seam = (u, out = new THREE.Vector3()) => farmShedV(W.seam.x + 0.0005, W.top + 0.0105, W.seam.z - W.seam.half + 2 * W.seam.half * u, out);
        weldRig.steadyAt = weldLocal(W.steady[0], WELD_TOP + WELD_FLAT.high, W.steady[1]); clearWeldBead(); syncWeldRig(); await farmUntil(() => Boolean(weldGloves.left), 6000); farmWeldGloveRests(); syncWeldRig(); farmWeldFrame(C.t + 1000);
        farmWeldFrame(C.t + 1000);
        farmSay('Putting my welding hood on', '⛑️', 'Eyes first. The arc is brighter than the sun.'); if (!(await farmWeldAt(W.hook.at, () => weldHoodCarry(1)))) return false;
        farmSay('Pulling the welding gloves on', '🧤', 'Dry leather, cuffs over the wrists.'); if (!(await farmWeldAt(W.gloves.at, async () => { await weldGlovesOn(); S.glovesAt = 'hands'; syncWeldRig(); }))) return false;
        if (!(await farmWeldAt(W.stand, async stay => {
          farmSay('Tacking the hinge', '⚡', 'A tack at each end, so the heat cannot pull it crooked.'); await weldGunUp(WELD_PROCESSES.mig); stay(); await farmWeldAim(); stay(); struck = true; await weldTacks([0.04, 0.96]); stay();
          farmSay('Welding the cracked gate hinge', '🔥', 'Hood down. Slow and even along the crack, watching the puddle.'); C.crack.visible = false; await weldRunBead(W.beadMs, stay); stay();
          farmSay('Looking the weld over', '🔎', 'Even ripples, no holes. That will hold.'); await weldDrawn(1.2); stay(); await weldGunDown(); weldRig.pose = { kind: 'look' }; await weldDrawn(2.5);
        }))) return false;
        farmWeldBeadKeep();
        farmSay('Taking the welding gloves off', '🧤', 'Off by the fingertips and back on the table.'); if (!(await farmWeldAt(W.gloves.at, async () => { await weldGlovesOff(); S.glovesAt = 'cart'; syncWeldRig(); }))) return false;
        farmSay('Hanging up my hood', '⛑️', 'Back on its hook. The hinge can cool meanwhile.'); if (!(await farmWeldAt(W.hook.at, () => weldHoodCarry(-1)))) return false;
        farmWeldEnd(plan); plan = undefined;
        farmSay('Laying the hinge back', '🔩', 'Cool enough to carry. It goes back on the gate with the next round.'); if (!(await farmWeldGo(W.stand)) || !(await farmPackWork(800, () => farmWeldGrips(new THREE.Vector3(), new THREE.Vector3())))) return false;
        carry(); if (!(await farmShedStand(farmShedSpot(...W.bench.at, 0, -1))) || !(await farmWeldMove(bench, benchQ, 1100))) return false;
        farmShedLog().weld = Math.floor(farmDayNow()); farmDiary('Welded the gate hinge', '🔥', 'The barn gate\'s hinge had cracked along its barrel. I tacked it at both ends and ran one bead over it at the table in the machine shed.'); ok = C.keep = true; return true;
      } finally { if (plan !== undefined) farmWeldEnd(plan); if (struck) useWeldSupplies(farmWeldPlan()); clearKeloReach(); weldRigFree('farm'); C.on = false; if (!ok) { farmWeldLay(); C.crack.visible = true; if (C.bead) { C.bead.removeFromParent(); C.bead = null; } } }
    }
// The bead goes with the hinge from here on (the rig's own is wiped when it is put away)
function farmWeldBeadKeep() {
      const C = farmWeld, b = weldRig.bead && weldRig.bead.solid; if (!b || !b.count) return; C.hinge.updateWorldMatrix(true, false); b.updateWorldMatrix(true, false);
      const n = b.count, c = new THREE.InstancedMesh(b.geometry, b.material, n), inv = C.hinge.matrixWorld.clone().invert().multiply(b.matrixWorld), m = new THREE.Matrix4(), k = new THREE.Color();
      for (let i = 0; i < n; i++) { b.getMatrixAt(i, m); c.setMatrixAt(i, m.premultiply(inv)); if (b.instanceColor) { b.getColorAt(i, k); c.setColorAt(i, k); } }
      c.name = 'farmWeld:bead'; c.receiveShadow = true; Object.assign(c.userData, { castLocked: true, solidPass: 'the bead' }); C.bead = c; C.hinge.add(c);
    }
// The rig given back to the Studio as it was
function farmWeldEnd(plan) {
      const s = weldSetupState(); if (weldRig.arc) weldStrike(false); Object.assign(weldRig, { pose: null, inHand: null, holdingGun: false, held: [], seam: null, leftAt: null, steadyAt: null, work: null, hoodDown: false, active: false, face: null, away: null, restHand: null }); weldHoodMove.on = false; clearKeloFocus(weldLookAt); clearWeldBead();
      ['left', 'right'].forEach(k => { if (weldGloves[k]) { weldGloves[k].rest = null; weldGloves[k].tail = null; } }); weldGlovesSettle('cart'); if (s.awayWas) { Object.assign(s, s.awayWas); delete s.awayWas; } if (plan !== undefined) weldLastPlan = plan; { const c = weldRig.cables.gun; c.a = c.b = null; } syncWeldRig();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmWeldFrame);
