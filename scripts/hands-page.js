// In the page, for scripts/hands-check.cjs: every frame how far his body and his hands go, and how far a hand is from what it holds or reaches for. cm of the real world (1.6 u = 1 m).
(() => {
  const S = window.__solid = { step: '', real: null }, rows = {}, U = 1.6, W = o => o.getWorldPosition(new THREE.Vector3()), cm = d => d / U * 100;
  const palm = (h, e) => { const w = W(h); return w.add(w.clone().sub(W(e)).normalize().multiplyScalar(KELO_PALM)); };
  let was = null, frames = 0;
  S.gap = (k, d) => { const r = S.row(k); r.n = (r.n || 0) + 1; r.max = Math.max(r.max || 0, d); if (d > 20) { r.over = (r.over || 0) + 1; const s = +(window.__clock.now / 1000 - 60).toFixed(1); if (!r.spans) r.spans = []; const q = r.spans[r.spans.length - 1]; if (q && s - q[1] < 0.3) { q[1] = s; q[2] = Math.max(q[2], Math.round(d)); } else if (r.spans.length < 8) r.spans.push([s, s, Math.round(d)]); } };
  S.row = k => rows[S.step + ' | ' + k] || (rows[S.step + ' | ' + k] = {});
  const most = (k, d, at) => { const r = S.row(k); if (d > 20) r.over20 = (r.over20 || 0) + 1; if (!(d <= r.max)) { r.max = d; r.at = at + ' at ' + (window.__clock.now / 1000 - 60).toFixed(1) + ' s, ' + String(state.moodTitle).slice(0, 40); } };
  S.frame = () => {
    frames++; scene.updateMatrixWorld();   // (as the drawing does, which is left out here: the plant barrier went up and still counted as down, and the truck stood before it for good)
    keloGroup.updateWorldMatrix(true, true);
    const cur = keloClip.cur, drive = cur && cur.A.name === 'drive' ? cur : null, ph = drive ? drive.phase : state.riding ? 'riding' : 'afoot';
    const now = { p: keloGroup.position.clone(), l: palm(keloLeftHand, keloLeftElbow), r: palm(keloRightHand, keloRightElbow), ride: state.riding, ph };
    const m = state.riding && vehicleMeshes[state.riding]; now.v = m ? m.position.clone() : null;
    if (was) {
      const mv = now.p.clone().sub(was.p), ve = now.v && was.v ? now.v.clone().sub(was.v) : new THREE.Vector3(), u = drive ? +(drive.t / drive.clip.d).toFixed(2) : 0;
      most('body ' + ph, cm(mv.clone().sub(ve).length()), was.ph + '>' + ph + ' u' + u);
      for (const s of ['l', 'r']) most('hand ' + s + ' ' + ph, cm(now[s].clone().sub(was[s]).sub(mv).length()), was.ph + '>' + ph + ' u' + u);
    }
    if (drive && ph !== 'loop') {
      const C = ph === 'in' ? keloCabOf(vehicleMeshes[state.riding] || {}) : keloCab.last; if (C && C.grab) {
        const s = C.door || (C.side > 0 ? 'l' : 'r'), u = ph === 'in' ? C.climbU || 0 : (keloCab.out && keloCab.out.u) || 0, on = Boolean(keloCab.holding);   // (from when his hand has got there until it lets go)
        const g = C.bar ? (ph === 'in' ? keloCabGrabPoint(C, s, new THREE.Vector3()) : keloCabBarPoint(C.bar[0], C.bar[1], s, new THREE.Vector3())) : C.grab.isVector3 ? C.grab : W(C.grab);
        // (TENTHS: by tenths of the climb, hand / shoulder to the handle, his height, where along the way)
        if (g) { const T = S.row('tenths ' + ph), q = Math.min(19, Math.floor(u * 20)), sh = W(s === 'l' ? keloLeftArm : keloRightArm); (T.t = T.t || {})[q * 5] = [cm(now[s].distanceTo(g)), cm(sh.distanceTo(g)), cm(now.p.y - g.y)].map(Math.round).join('/'); }
        if (g) S.row('held ' + ph).n = (S.row('held ' + ph).n || 0) + (on ? 1 : 0);
        if (on && g && Number.isFinite(g.x)) S.gap('hand to handle ' + ph, cm(now[s].distanceTo(g)));
      }
    }
    // in the seat: each hand on what it holds (wheel, stick, oar)
    if (ph === 'loop' && state.riding && drive.t > 0) { const C = keloCabOf(vehicleMeshes[state.riding] || {}); const B = typeof boatPush !== 'undefined' && boatPush && boatPush.id === state.riding ? boatPush : null, ship = typeof boatShipped !== 'undefined' && boatShipped === state.riding, holds = s => B ? B[s] : ship ? null : C.hand[s];
      if (C) for (const s of ['l', 'r']) if (holds(s)) { const g = W(holds(s)), L = v => keloGroup.worldToLocal(v.clone()).toArray().map(q => +q.toFixed(2)).join(','), d = cm(now[s].distanceTo(g)); if (window.__far && d > 30 && !(S.said > 6)) { S.said = (S.said || 0) + 1; const R = keloReachTargets(); S.row('far ' + S.said + ' ' + s + ' grip ' + L(g) + ' palm ' + L(now[s]) + ' shoulder ' + L(W(s === 'l' ? keloLeftArm : keloRightArm)) + ' reach ' + (R ? Object.entries(R).map(([k, v]) => k + ' ' + (v && v.x !== undefined ? L(v) : v)) : R) + ' ride ' + JSON.stringify(Object.entries(keloClipRideReach() || {}).map(([k, v]) => k + ' ' + (v ? L(v) : v))) + ' rot ' + [keloGroup.rotation.x, keloGroup.rotation.z].map(q => q.toFixed(2)) + ' fn ' + (keloReach.fn ? keloReach.fn.name || 'anon' : '')).max = 99; } S.gap('on the grip ' + s + (B ? ' shoving' : ''), d); } }
    // the fuel nozzle and the cap: his palm on them, how far they go in a frame, and the spout in the filler while it runs
    const H = typeof fuelHand !== 'undefined' && fuelHand.rig;
    if (H) {
      const z = W(H.nozzle); now.z = z; S.since = S.last === H.nozzle.parent ? (S.since || 0) + 1 : 0; S.last = H.nozzle.parent;
      if (H.nozzle.parent !== H.home) S.gap('nozzle in his hand', cm(now.l.distanceTo(z)));
      if (fuelHand.cap && fuelHand.cap.position.distanceTo(S.cap || (S.cap = fuelHand.cap.position.clone())) > 1e-4) S.gap('cap in his hand', cm(now.r.distanceTo(W(fuelHand.cap)))); S.cap = fuelHand.cap ? fuelHand.cap.position.clone() : null;
      if (was && was.z) most('nozzle a frame', cm(z.distanceTo(was.z)), H.nozzle.parent === scene ? 'at the filler' : H.nozzle.parent === keloGroup ? 'carried' : 'at the pump');
      const p = H.pts; if (p) { const a = H.home.localToWorld(p[p.length - 1].clone()); S.gap('hose end to the nozzle', cm(a.distanceTo(z))); let l = 0; for (let i = 1; i < p.length; i++) l += p[i].distanceTo(p[i - 1]); const r = S.row('hose length'); r.max = Math.max(r.max || 0, cm(l)); }
    }
    // what he carries, as it moves (it lies still until his hand is there): the nearer palm to its surface (its triangles in its own frame, taken once; a big one's every few)
    const Y = typeof carriedObject !== 'undefined' && carriedObject; now.y = Y && Y.parent ? W(Y) : null; if (now.y && was && was.y && was.Y === Y && cm(now.y.distanceTo(was.y)) > 0.4) S.gap('carried ' + String(Y.userData.itemName || Y.name || state.moodTitle).slice(0, 40), cm(Math.min(...['l', 'r'].map(h => S.near(Y, now[h]))))); now.Y = Y;
    if (S.more) S.more(now, was, cm); was = now;
  };
  const kept = new WeakMap(), T = new THREE.Triangle(), Q = new THREE.Vector3();
  S.near = (Y, p) => {
    Y.updateMatrixWorld(true); let L = kept.get(Y); if (!L || L.at < frames - 90) {   // (its real model may arrive later)
      const inv = Y.matrixWorld.clone().invert(), M = new THREE.Matrix4(); L = { at: frames, t: [] };
      Y.traverse(o => { const g = o.isMesh && o.visible && !o.userData.isLabel && o.geometry, a = g && g.attributes.position; if (!a) return; M.multiplyMatrices(inv, o.matrixWorld); const n = g.index ? g.index.count : a.count, st = 3 * Math.max(1, Math.ceil(n / 6000)); for (let i = 0; i + 2 < n; i += st) L.t.push([0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(a, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(M))); });
      kept.set(Y, L); }
    const q = Y.worldToLocal(p.clone()), k = Y.getWorldScale(new THREE.Vector3()).x; let d = 1e9; for (const t of L.t) { T.set(...t); T.closestPointToPoint(q, Q); d = Math.min(d, Q.distanceToSquared(q)); } return L.t.length ? Math.sqrt(d) * k : 0;
  };
  const go = window.__clock.go; window.__clock.go = async ms => { const r = await go(ms); S.frame(); return r; };
  S.report = () => ({ hits: Object.entries(rows).map(([k, r]) => ({ k, ...r })), frames });
})();
