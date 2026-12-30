// In the page, for scripts/all-jobs.cjs --grips 1 (with --hands 1 --looks 1): each thing he holds from the moment he has it until it is gone. How far each
// palm is from it (cm, to the boxes of its parts), standing, walking and being put away, and pictures of those moments (scripts/hands-look.js). __grips.sum()
{
  const C = window.__clock, go = C.go, V = () => new THREE.Vector3(), L = V(), R = V(), box = new THREE.Box3(), one = new THREE.Box3(), was = V(), S = []; let at = 0, cur = null;
  const dist = o => { let l = 1e9, r = 1e9; box.makeEmpty(); o.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry || !m.geometry.attributes.position) return; one.setFromObject(m, true); if (one.isEmpty()) return; box.union(one); l = Math.min(l, one.distanceToPoint(L)); r = Math.min(r, one.distanceToPoint(R)); }); return [l / 1.6 * 100, r / 1.6 * 100]; };
  const shoot = (q, what) => { if (window.__lookAt) window.__lookAt(`${q.name}: ${what} [${String(state.moodTitle || '-').slice(0, 40)}]`, q.s); };
  // (at a table: how near the end of what he eats, or the piece in his fingers, comes to his mouth, bite by bite, and a picture of it there)
  const eats = window.__eats = []; let low = null; const tick = dt => {
    if (/^Eating/.test(state.moodTitle || '')) { const f = carriedObject && carriedObject.userData.eatOut && carriedObject.userData.eatOut.tips ? carriedObject : null, pc = scene.getObjectByName('la-bite'), a = f ? eatOutTip(f, V(), true) : pc && pc.visible ? pc.getWorldPosition(V()) : null;
      if (a) { const d = +(a.distanceTo(keloMouth.getWorldPosition(V())) / 1.6 * 100).toFixed(0); if (low === null || d < low.d) low = { d, shot: false }; else if (d > low.d + 1 && !low.shot && low.d < 40) { low.shot = true; eats.push(low.d); if (window.__lookAt && eats.length % 6 === 2) window.__lookAt('Eating, at his mouth, nearest ' + low.d + ' cm', C.now / 1000); } if (d > low.d + 15) low = null; } }
    const o = (typeof carriedObject !== 'undefined' ? carriedObject : undefined) || null, H = keloHand, st = !o && H.stows.length ? H.stows[H.stows.length - 1].obj : null;
    if (cur && o !== cur.o && !(st === cur.o || H.down && H.down.obj === cur.o || H.pack && H.pack.obj === cur.o)) { S.push(cur.q); cur = null; }
    if (o && !cur) cur = { o, q: { name: String(o.userData.itemName || o.name || 'a prop').slice(0, 40), card: String(state.moodTitle || '-').slice(0, 50), s: 0, still: [], walk: [], took: 0, shots: {} } };
    if (!cur) return; const q = cur.q; q.s += dt; keloGroup.updateMatrixWorld(true); for (const [h, out] of [[keloLeftHand, L], [keloRightHand, R]]) h.localToWorld(out.set(0, -KELO_PALM, 0));
    const p = keloGroup.getWorldPosition(V()), moved = p.distanceTo(was) > 0.02 * dt / 0.1; was.copy(p); const u = cur.o.userData, single = Boolean(u.inFist || u.hangAt || u.fist || softInOneHand(cur.o));
    const phase = H.out && H.out.obj === cur.o ? 'out' : H.pack && H.pack.obj === cur.o ? 'pack' : st === cur.o ? 'shrinks' : H.down && H.down.obj === cur.o ? 'down' : H.up && H.up.obj === cur.o ? 'up' : moved ? 'walk' : 'still', k = q.shots;
    q.last = phase; q.since = q.phase === phase ? q.since + dt : 0; q.phase = phase;
    if (phase === 'shrinks' || phase === 'pack' || phase === 'down' || phase === 'out') { if (!k[phase]) { k[phase] = 1; q.out = q.since; shoot(q, phase); } else if (k[phase] < 4 && (phase === 'pack' || phase === 'out') && q.since > k[phase] * 0.45) { k[phase]++; shoot(q, phase); } }
    if (phase !== 'still' && phase !== 'walk') return; const d = dist(cur.o), off = single ? Math.min(d[0], d[1]) : Math.max(d[0], d[1]); (q[phase]).push([+d[0].toFixed(0), +d[1].toFixed(0)]); q.single = single; q.size = box.getSize(V()).toArray().map(v => +(v / 1.6).toFixed(2));
    if (q.since > 1 && !k[phase]) { k[phase] = 1; shoot(q, `${phase} l ${d[0].toFixed(0)} r ${d[1].toFixed(0)} cm`); }
    q.bad = off > 10 ? (q.bad || 0) + dt : 0; if (off > 10) q.badS = (q.badS || 0) + dt; if (q.bad > 0.5 && !(k.bad > 1) && q.since > 0.4 && !(q.badAt && C.now - q.badAt < 4000)) { k.bad = (k.bad || 0) + 1; q.badAt = C.now; shoot(q, `OFF ${phase} l ${d[0].toFixed(0)} r ${d[1].toFixed(0)} cm`); }
  };
  const mid = (A, i) => { const a = A.map(q => q[i]).sort((x, y) => x - y); return a.length ? a[a.length >> 1] + '/' + a[Math.floor(a.length * 0.95)] : '-'; };
  window.__grips = { reset() { S.length = 0; eats.length = 0; cur = null; }, sum() { return [...(eats.length ? [{ name: 'to his mouth, cm: ' + eats.join(' '), s: 0 }] : []), ...S, ...(cur ? [cur.q] : [])].map(q => (!q.still ? q : { name: q.name, card: q.card, s: +q.s.toFixed(1), size: q.size, single: q.single, still: 'l ' + mid(q.still, 0) + ' r ' + mid(q.still, 1), walk: 'l ' + mid(q.walk, 0) + ' r ' + mid(q.walk, 1), off10: +(q.badS || 0).toFixed(1), end: q.last })); } };
  C.go = async ms => { await go(ms); if (C.now - at >= 90) { const dt = Math.min(0.5, (C.now - at) / 1000); at = C.now; tick(dt); } };
}
