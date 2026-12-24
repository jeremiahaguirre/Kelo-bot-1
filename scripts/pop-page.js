// In the page, for scripts/pop-check.cjs: every tenth of a second, which drawn things near him are there that were not there a moment ago, which are
// gone, and which have jumped; and what comes into or goes out of his hands without having lain anywhere. Nothing is judged here, only logged.
// (gather and depth, scripts/solid-page.js's: the walks round what is built and the soles in snow are planned with them)
(() => {
  const NEAR = 19, EVERY = 3, U = 1.6;             // units (12 m), frames
  const { gather, depth, shapeOf, treeFor } = window.__solid || {}, S = window.__solid = { gather, depth, shapeOf, treeFor, step: '', real: null }, log = new Map(), box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3();
  let n = 0, prev = null, held = null, walked = 0, at = null, warm = 0;
  // (not things: weather, light, marks on the ground, labels, the ground itself, he himself)
  const skip = o => o === keloGroup || o.isLight || o.isCamera || o.isSprite || o.isPoints || o.isLine || (o.userData && (o.userData.isLabel || o.userData.noPop)) || (o === terrainGroundMesh) || /batch|snow|rain|foot|mark|dust|smoke|spark|steam|splash|shadow|sky|cloud|star|chunk|decal|glow|beam|label/i.test(o.name || '');
  const faint = m => { const q = Array.isArray(m) ? m[0] : m; return !q || q.visible === false || (q.transparent && q.opacity < 0.06); };
  function look() {
    const all = new Map();
    const walk = (o, p) => {
      if (!o.visible || skip(o)) return false;
      let any = Boolean(o.isMesh && !faint(o.material) && !(o.isInstancedMesh && !o.count));
      const e = { o, p, any: false };
      all.set(o, e);
      for (const k of o.children) if (walk(k, o)) any = true;
      e.any = any;
      if (!any) all.delete(o);
      return any;
    };
    for (const o of scene.children) walk(o, scene);
    return all;
  }
  const where = o => { box.setFromObject(o); if (box.isEmpty()) return null; box.getCenter(c); box.getSize(sz); return { x: c.x, y: c.y, z: c.z, w: sz.x, h: sz.y, d: sz.z }; };
  // (where a thing that was taken out of its parent this moment stood in it)
  const was = (o, p) => { const q = o.parent; if (q === p) return where(o); if (q) return null; o.parent = p; try { return where(o); } finally { o.parent = q; o.updateMatrixWorld(true); } };
  const name = o => { const r = []; for (let q = o; q && q !== scene && r.length < 3; q = q.parent) { const s = q.userData && (q.userData.itemName || q.userData.buildingModel || q.userData.what) || q.name; if (s) r.push(String(s).slice(0, 40)); } return r.join(' < ') || (o.isMesh ? `mesh ${o.geometry.type} ${o.material && o.material.name || ''} ${o.material && o.material.color ? '#' + o.material.color.getHexString() : ''}` : `group of ${o.children.length} (${inIt(o)})`); };
  // (a thing without a name: what it is made of, the first few of its parts, so that it can be found in the code)
  const inIt = o => { const r = []; o.traverse(q => { if (q.isMesh && r.length < 3 && q.material) { const m = Array.isArray(q.material) ? q.material[0] : q.material; r.push((q.geometry.type || '').replace('Geometry', '').slice(0, 8) + (m.name ? ' ' + m.name : '') + (m.color ? ' #' + m.color.getHexString() : '')); } }); return r.join(', '); };
  const dist = (P, q) => { const dx = Math.max(0, Math.abs(P.x - q.x) - q.w / 2), dz = Math.max(0, Math.abs(P.z - q.z) - q.d / 2), dy = Math.max(0, Math.abs(P.y + 1 - q.y) - q.h / 2 - 1); return dy > 2.6 || Math.max(q.w, q.d) > 16 ? 1e9 : Math.hypot(dx, dy, dz); };   // (another floor; a whole chunk of the land drawn as one)
  const known = {}, T0 = performance.now(), LOADING = 10000;
  // (known by name, userData.popOk: why it may come and go; counted apart)
  const ok = o => { for (let q = o; q && q !== scene; q = q.parent) if (q.userData && q.userData.popOk) return q.userData.popOk; return null; };
  // (known by what it is: a town room opened for the lens as he goes in and shut behind him, js/interiors.js interiorShow; lamps and screens going on and
  // off; the Workshop's machines loading behind its walls while he is out of doors)
  const lampsOnly = o => { let n = 0, all = true; o.traverse(q => { if (q.isMesh) { n++; const m = Array.isArray(q.material) ? q.material[0] : q.material; if (!m || !m.isMeshBasicMaterial) all = false; } }); return n > 0 && all; };
  const known1 = (o, w) => {
    if (typeof interiorRooms !== 'undefined') for (const k in interiorRooms) { const r = interiorRooms[k]; if (r && (o === r.inside || o === r.front || o === r.roof)) return 'a room opened or shut as he goes in or out'; }
    if (lampsOnly(o)) return 'lamps and screens on or off';
    if (!indoorTrip.active && typeof WORKSHOP_SITE !== 'undefined' && Math.abs(w.x - WORKSHOP_SITE.x) < WORKSHOP_SITE.w / 2 - 0.3 && w.z < WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 - 0.3 && w.z > WORKSHOP_SITE.z + WS_WING.z - WS_WING.d / 2 + 0.3 && Math.hypot(w.x - keloGroup.position.x, w.z - keloGroup.position.z) > 5) return 'behind the Workshop\'s walls, he is out of doors';
    return null; };
  function note(kind, o, w, d, extra = '') {
    const why = performance.now() - T0 < LOADING ? 'models in for their stand-ins, the first seconds' : ok(o) || (/hands|jumps/.test(kind) ? null : known1(o, w)); if (why) { known[why] = (known[why] || 0) + 1; return; }
    const s = [w.w, w.h, w.d].map(v => +(v / U).toFixed(2)), k = kind + '|' + name(o).replace(/\d+/g, '#') + '|' + S.step, e = log.get(k) || { kind, what: name(o), size: s, m: 99, n: 0, step: S.step, title: state.moodTitle, first: +(performance.now() / 1000).toFixed(1), at: [w.x, w.y, w.z].map(v => +v.toFixed(1)), extra, inside: typeof indoorTrip !== 'undefined' && indoorTrip.active };
    e.n++; e.m = Math.min(e.m, +(d / U).toFixed(1)); log.set(k, e);
  }
  const same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.35 && Math.abs(Math.max(a.w, a.h, a.d) / Math.max(b.w, b.h, b.d) - 1) < 0.35;
  const places = new Map();                          // object -> where it was (only what is near)
  // His hands, every frame: how far the palm of each is from what it goes for (js/kelo-ik.js, once it is fully on it), and how far the nearer
  // one is from the thing he carries (the boxes of its drawn parts, each in its own frame). Over 20 cm is logged, with the furthest and the frames
  const away = { left: 0, right: 0 }; let goal = null; { const f = keloReachTargets; keloReachTargets = (...q) => (goal = f(...q)); }
  const palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)), bx = new THREE.Box3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), HAND = 0.2 * U;
  const toThing = (o, p) => { let best = 1e9; o.traverseVisible(m => { if (!m.isMesh || faint(m.material)) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bx.copy(m.geometry.boundingBox); q1.copy(p); m.worldToLocal(q1); bx.clampPoint(q1, q2); best = Math.min(best, m.localToWorld(q2).distanceTo(p)); }); return best; };
  const far = (what, d) => { const cm = Math.round(d / U * 1000) / 10, P = keloGroup.position, k = 'hand|' + what + '|' + S.step + '|' + state.moodTitle, e = log.get(k) || { kind: 'hand', what, size: [0, 0, 0], m: 0, n: 0, step: S.step, title: state.moodTitle, first: +(performance.now() / 1000).toFixed(1), at: [], cm: 0, extra: '', inside: indoorTrip.active }; e.n++; if (cm > e.cm) { e.cm = cm; e.extra = cm + ' cm'; e.at = [P.x, P.y, P.z].map(v => +v.toFixed(1)); } log.set(k, e); };
  S.palms = o => { o.updateWorldMatrix(true, true); return [toThing(o, palm(keloLeftHand)), toThing(o, palm(keloRightHand))].map(d => d / U * 100); };
  function hands() {
    const K = keloIK, H = carriedObject, g = goal; goal = null; if (!g && !H) return;
    const l = palm(keloLeftHand), r = palm(keloRightHand); known['frames his hands were measured'] = (known['frames his hands were measured'] || 0) + 1;
// (on its way to a new place it may take 0.6 s)
    for (const [side, p, t, w] of [['left', l, g && (g.both || g.l), K.reachWL], ['right', r, g && (g.both || g.r), K.reachWR]]) { const d = t && w > 0.98 ? p.distanceTo(t) : 0; away[side] = d > HAND ? away[side] + 1 : 0; if (away[side] > 18) far(side + ' hand from its place', d); }
    if (H && under(H)) { H.updateWorldMatrix(true, true); const d = Math.min(toThing(H, l), toThing(H, r)); if (d < 1e8 && d > HAND) far('both hands from ' + name(H), d); }
  }
  S.frame = () => {
    hands();
    const P = keloGroup.position;
    if (at) walked += Math.min(1, Math.hypot(P.x - at.x, P.z - at.z)); at = { x: P.x, z: P.z };
    if (++n % EVERY) return;
    scene.updateMatrixWorld();
    let took = false;             // (what he holds now was drawn there a moment ago, as another object: a machine's piece and the one he carries)
    const all = look(), H = typeof carriedObject !== 'undefined' ? carriedObject : null;
    if (prev && ++warm > 5) {
      const come = [], gone = [];
      for (const [o, e] of all) if (!prev.has(o) && (e.p === scene || prev.has(e.p))) { const w = where(o); if (w && dist(P, w) < NEAR && Math.max(w.w, w.h, w.d) > 0.03) come.push({ o, w }); }
      for (const [o, e] of prev) if (!all.has(o) && (e.p === scene || all.has(e.p))) { const w = places.get(o) || was(o, e.p); if (w && dist(P, w) < NEAR && Math.max(w.w, w.h, w.d) > 0.03 && !under(o)) gone.push({ o, w }); }
      took = Boolean(H && H !== held && gone.length && (() => { H.updateWorldMatrix(true, true); const w = where(H), i = w ? gone.findIndex(b => same(w, b.w)) : -1; if (i >= 0) { gone.splice(i, 1); const j = come.findIndex(a => a.o === H); if (j >= 0) come.splice(j, 1); } return i >= 0; })());
      // (and what he held is the machine's own piece now, right where his hands were)
      if (held && !H && !held.parent && handAt) { const i = come.findIndex(a => same(a.w, handAt)); if (i >= 0) come.splice(i, 1); }
      // (nor what he was just setting down: from hand to its place it is one drawn thing, there it becomes the machine's own piece)
      for (const [o, w] of lastAt) if (!o.parent && !swapped.has(o)) { const i = come.findIndex(a => same(a.w, w)); if (i >= 0) { come.splice(i, 1); swapped.add(o); lost.add(o); } }
      // (the pieces of one thing built again in its place, in one frame: as a whole they fill the room they filled before)
      for (const p of new Set(come.map(a => all.get(a.o).p))) {
        const A = come.filter(a => all.get(a.o).p === p), B = gone.filter(b => prev.get(b.o).p === p);
        if (p === scene || !B.length || !(p.children.length > 1 || B.length > 1)) continue;
        const u = l => { const r = new THREE.Box3(); l.forEach(({ w }) => { r.expandByPoint(c.set(w.x - w.w / 2, w.y - w.h / 2, w.z - w.d / 2)); r.expandByPoint(c.set(w.x + w.w / 2, w.y + w.h / 2, w.z + w.d / 2)); }); r.getCenter(c); r.getSize(sz); return { x: c.x, y: c.y, z: c.z, w: sz.x, h: sz.y, d: sz.z }; };
        if (same(u(A), u(B))) { A.forEach(a => come.splice(come.indexOf(a), 1)); B.forEach(b => gone.splice(gone.indexOf(b), 1)); }
      }
      // (one thing in the place of another at once, the same size within a third: a model in for its stand-in, a tool changed to its twin)
      for (const a of come) {
        const i = gone.findIndex(b => same(a.w, b.w));
        if (i >= 0) { gone.splice(i, 1); continue; }
        if (wasHeld.has(a.o)) continue;               // (he set it down)
        note('appears', a.o, a.w, dist(P, a.w));
      }
      for (const b of gone) note('vanishes', b.o, b.w, dist(P, b.w), b.o.parent ? 'hidden' : 'taken out');
    }
    // jumps: only things standing by themselves in the scene (parts of a machine move as they like)
    const now = new Map();
    for (const [o, e] of all) {
      if (e.p !== scene && !places.has(o) && !(prev && !prev.has(o))) continue;
      if (e.p !== scene) continue;
      const m = o.position, was = places.get(o);
      if (was && was.key && Math.abs(m.x - was.px) + Math.abs(m.y - was.py) + Math.abs(m.z - was.pz) < 1e-4) { now.set(o, was); continue; }
      if (Math.hypot(m.x - P.x, m.z - P.z) > 60) continue;
      const w = where(o); if (!w) continue;
      Object.assign(w, { key: true, px: m.x, py: m.y, pz: m.z });
      if (was) { const j = Math.hypot(w.px - was.px, w.py - was.py, w.pz - was.pz); w.v = j; if (j > 0.55 && j > 2.5 * (was.v || 0) + 0.3 && dist(P, w) < NEAR && warm > 5) note('jumps', o, w, dist(P, w), (j / U).toFixed(1) + ' m'); }
      now.set(o, w);
    }
    // his hands
    if (H !== held && warm > 5) {
      if (H && !took && !(prev && prev.has(H)) && !wasHeld.has(H)) { H.updateWorldMatrix(true, true); const w = where(H); if (w) note('into his hands from nowhere', H, w, 0); }
      if (held && !held.parent && !H) { const w = handAt || { x: P.x, y: P.y, z: P.z, w: 0, h: 0, d: 0 }; note('gone from his hands', held, w, 0); }
      held = H;
    }
    for (const o of wasHeld) if (o.parent) { const w = where(o); if (w) lastAt.set(o, w); }
    if (H) { wasHeld.add(H); placedAt.delete(H);   /* (taken up again: where it lay does not count any more) */ handAt = where(H) || handAt; }
    for (const o of wasHeld) if (o !== H && !o.parent && !lost.has(o)) { lost.add(o); if (placedAt.has(o)) note('set down, then gone', o, placedAt.get(o), dist(P, placedAt.get(o))); } else if (o !== H && o.parent && !under(o)) { const w = where(o); if (w) placedAt.set(o, w); }
    places.clear(); for (const [o, w] of now) places.set(o, w);
    prev = all;
  };
  const lastAt = new Map(), swapped = new Set(), wasHeld = new Set(), lost = new Set(), placedAt = new Map(); let handAt = null;
  function under(o) { for (let q = o; q; q = q.parent) if (q === keloGroup) return true; return false; }
  S.report = () => ({ hits: [...log.values()], walked: Math.round(walked / U), frames: n, known });
})();
