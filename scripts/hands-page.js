// In the page, for scripts/all-jobs.cjs --hands 1 (BUG-689): four times a second, what he has in his hands and what his card says then.
// __hands.by[card] = { still, walk: seconds on foot standing and walking; held: { thing: s } that goes with his hands (carriedObject, keloHeldTool, any
// prop in his own group); near: { thing: s } a small thing in the world within 20 cm of a palm; off: { thing: s } "held", but more than 20 cm off both
// palms; empty: s standing with neither; clip: { act: s } }. scripts/hands-table.cjs makes the table of it.
{
  const C = window.__clock, go = C.go, V = () => new THREE.Vector3(), L = V(), R = V(), box = new THREE.Box3(), size = V(), REACH = 0.32;
  const body = new Set(); keloGroup.traverse(o => body.add(o));
  const H = window.__hands = { by: {}, reset() { this.by = {}; } }; let at = 0, listAt = -1e9, list = [], was = V();
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const name = o => { for (let p = o; p && p !== scene && p !== keloGroup; p = p.parent) { const u = p.userData || {}, n = u.itemName || u.machineKey || u.piece || u.kind || u.realModelFile || p.name; if (n && typeof n === 'string') return n.slice(0, 40); } return 'a prop'; };
  const small = () => { box.getSize(size); const d = [size.x, size.y, size.z].sort((a, b) => a - b); return !box.isEmpty() && d[1] < 1.1; };
  // (a mesh by its own ball first: precise boxes only of what is close)
  const palms = () => { for (const [h, out] of [[keloLeftHand, L], [keloRightHand, R]]) h.localToWorld(out.set(0, -KELO_PALM, 0)); };
  const dist = o => { box.setFromObject(o, true); return Math.min(box.distanceToPoint(L), box.distanceToPoint(R)); };
  const add = (o, k, s) => { o[k] = +((o[k] || 0) + s).toFixed(2); };
  const look = dt => {
    if (state.riding || !keloGroup.visible) return; const t = String(state.moodTitle || '-').slice(0, 80), B = H.by[t] || (H.by[t] = { still: 0, walk: 0, empty: 0, held: {}, near: {}, off: {}, clip: {} });
    const p = keloGroup.getWorldPosition(V()), moved = p.distanceTo(was) > 0.02; was.copy(p); B[moved ? 'walk' : 'still'] = +(B[moved ? 'walk' : 'still'] + dt).toFixed(2); if (moved) return;
    const cl = keloClip.cur ? keloClip.cur.A.name : typeof keloAnim !== 'undefined' && keloAnim.mode || '-'; add(B.clip, cl, dt); palms();
    const own = []; const c = (typeof carriedObject !== 'undefined' ? carriedObject : undefined), k = (typeof keloHeldTool !== 'undefined' && keloHeldTool ? keloHeldTool.obj : undefined); if (c) own.push(c); if (k && k !== c) own.push(k);
    keloGroup.traverse(o => { if (o.isMesh && !body.has(o) && !own.some(q => { for (let a = o; a; a = a.parent) if (a === q) return true; return false; })) own.push(o); });
    let any = false; const seen = new Set(); for (const o of own) { if (!shown(o)) continue; const d = dist(o), n = name(o); if (box.isEmpty()) continue; if (d < REACH) { any = true; if (!seen.has(n)) add(B.held, n, dt); seen.add(n); } else if (o === c || o === k) add(B.off, n, dt); }
    if (!any) { if (C.now - listAt > 1000) { listAt = C.now; list = []; const walk = o => { if (!o.visible || o === keloGroup) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { const G = o.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); const s = V().copy(G.boundingSphere.center).applyMatrix4(o.matrixWorld), r = G.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r < 2 && s.distanceTo(p) < r + 2.5) list.push(o); } o.children.forEach(walk); }; walk(scene); }
      let best = null, bs = 1e9; for (const o of list) { if (!o.parent) continue; const d = dist(o); if (d < REACH && small()) { const v = size.length(); if (v < bs) { bs = v; best = o; } } } if (best) { any = true; add(B.near, name(best), dt); } }
    if (!any) B.empty = +(B.empty + dt).toFixed(2);
    if (window.__lookFor) window.__lookFor(t, B.still);
  };
  C.go = async ms => { await go(ms); if (C.now - at >= 250) { const dt = Math.min(0.5, (C.now - at) / 1000); at = C.now; look(dt); } };
}
