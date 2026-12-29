// The rest of what moves, for scripts/solid-check.cjs, loaded in the page after scripts/solid-page.js (which measures his body and
// the vehicles at home): what he carries, LA's cars (the town's and the Kuber) and LA's people, against what is drawn, against each
// other and against him. The same measure: drawn triangles, touches deeper than 3 cm.
//   cars, carried   chords straight through what is drawn of them, from side to side and end to end (S.chordsOf), meeting a face
//   people          an upright capsule for the trunk (0.115 m thick each way), from the hips to the shoulders
(() => {
  // (a part as it is made, not as the camera has faded it: js/vehiclesolid.js vsOwnMat. Faded to 4 % it counted as air here)
  const ownMat = o => { const f = typeof fcamFades !== 'undefined' && fcamFades.get(o), m = f && o.material === f.copy ? f.own : o.material; return Array.isArray(m) ? m[0] : m; };
  const S = window.__solid, U = 1.6, tol = S.tol, R_MAN = 0.18, P = S.people = { watched: 0, cars: 0, metres: 0 };
  const hit = (key, make, deep, ms, at) => { let h = S.hits.get(key); if (!h) S.hits.set(key, h = { part: '', copy: -1, size: [0, 0, 0], thing: at, at, deep: 0, ms: 0, doing: '', step: S.step, floor: '', ...make() }); h.ms += ms; if (deep > h.deep) { h.deep = deep; h.at = at; h.doing = String(state.moodTitle || '').slice(0, 60); } };
  const r2 = v => +v.toFixed(2), under = (o, r) => { while (o) { if (o === r) return true; o = o.parent; } return false; };
  // --- what stands still in LA: one list in squares, made anew now and then (looking the whole town through takes long)
  const C = 6; let grid = null, gridAt = -1e9, seen = 0;
  const moving = o => { while (o) { if (/^la-(traffic|kuber|walk)/.test(o.name || '') || (o.userData && o.userData.kuber)) return true; o = o.parent; } return false; };
  function still() {
    if (grid && S.frames - gridAt < 240) return grid;
    grid = new Map(); gridAt = S.frames; seen = 0;
    for (const it of S.gather(LA_ORIGIN.x, LA_ORIGIN.z, 900)) {
      if (moving(it.o)) continue; S.shapeOf(it); const b = it.box; if (b.max.y < 0.6 || b.min.y > 60 || b.max.x - b.min.x > 1200) continue; seen++;
      for (let i = Math.floor(b.min.x / C); i <= Math.floor(b.max.x / C); i++) for (let j = Math.floor(b.min.z / C); j <= Math.floor(b.max.z / C); j++) { const k = i * 100003 + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(it); }
    }
    return grid;
  }
  function near(x, z, r) { const out = new Set(), G = still(); for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) { const l = G.get(i * 100003 + j); if (l) for (const it of l) if (S.shown(it.o)) out.add(it); } return out; }
  const partsOf = g => { const out = []; (function go(o) { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position) { const m = ownMat(o); if (m && m.blending !== THREE.AdditiveBlending && !(m.transparent && m.opacity < 0.2) && m.visible !== false && m.depthWrite !== false) out.push({ o, i: -1, geo: o.geometry }); } o.children.forEach(go); })(g); return out; };
  // --- chords of a moving thing through an item
  const worldChords = (K, g) => K.chords.map(c => [c[0].clone().applyMatrix4(g.matrixWorld), c[1].clone().applyMatrix4(g.matrixWorld)]);
  function chordsIn(A, it) {
    const sh = S.shapeOf(it), B = it.box; let deep = 0, where = null, T = null;
    for (const [a, b] of A) {
      if (B.min.x > Math.max(a.x, b.x) || B.max.x < Math.min(a.x, b.x) || B.min.y > Math.max(a.y, b.y) || B.max.y < Math.min(a.y, b.y) || B.min.z > Math.max(a.z, b.z) || B.max.z < Math.min(a.z, b.z)) continue;
      T = T || S.treeFor(sh); const p = S.into(sh, a), q = S.into(sh, b), t = T.tri, len = a.distanceTo(b);
      S.visit(T, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2]), i => { const h = S.segHitsTri(p, q, [t[i], t[i + 1], t[i + 2]], [t[i + 3], t[i + 4], t[i + 5]], [t[i + 6], t[i + 7], t[i + 8]]); if (h >= 0) { const d = Math.min(h, 1 - h) * len + tol; if (d > deep) { deep = d; where = a.clone().lerp(b, h); } } });
    }
    return deep ? { deep, where } : null;
  }
  // --- LA
  const people = () => { const W = laWorld, C = W && W.crowd; return C && C.people ? C.people.filter(p => p.root && p.root.visible && S.shown(p.root)) : []; };
  const manAt = p => { const v = p.root.getWorldPosition(new THREE.Vector3()), k = (p.heightM || 1.72) * U; return { p, x: v.x, y: v.y, z: v.z, a: new THREE.Vector3(v.x, v.y + k * 0.5, v.z), b: new THREE.Vector3(v.x, v.y + k * 0.8, v.z) }; };
  const carK = new Map(), was = new Map(); let turn = 0;
  function la(ms) {
    if (typeof laWorld === 'undefined' || !laWorld || !laWorld.group || typeof laTrip === 'undefined' || !laTrip.inLA) return;
    const W = laWorld, men = people().map(manAt), T = W.traffic || { cars: [], others: [] }, cars = [...T.cars, ...(T.others || [])].map(d => d.car).filter(g => g && g.parent && S.shown(g));
    turn++; P.watched = Math.max(P.watched, men.length); P.cars = Math.max(P.cars, cars.length);
    const me = keloGroup && S.shown(keloGroup) ? S.body() : [], riding = Boolean(laTrip.kuber);
    // people: a third of them against the town each frame (they walk 5 cm a frame), each against each other and him every frame
    men.forEach((m, i) => {
      const w = was.get(m.p); if (w) { const d = Math.hypot(m.x - w.x, m.z - w.z); if (d < 2) P.metres += d / U; } was.set(m.p, { x: m.x, z: m.z });
      const seated = m.p.fixed, name = 'LA person ' + i;
      for (let j = i + 1; j < men.length; j++) { const o = men[j]; if (Math.abs(o.y - m.y) > 1.5 || seated && o.p.fixed) continue; const d = 2 * R_MAN - Math.hypot(o.x - m.x, o.z - m.z); if (d > tol) hit('pp' + i + '|' + j, () => ({ what: 'another person', vehicle: name, how: 'LA person', kind: '' }), d, ms, [r2(m.x), r2(m.y), r2(m.z)]); }
      if (!riding) for (const [n, a, b, r] of me) { if (n !== 'trunk') continue; const c = a.clone().lerp(b, 0.5); if (Math.abs(c.y - (m.a.y + m.b.y) / 2) > 1.4) continue; const d = r + R_MAN - Math.hypot(c.x - m.x, c.z - m.z); if (d > tol) hit('pk' + i + '|' + Math.round(m.x / 2) + Math.round(m.z / 2), () => ({ what: 'LA person', how: 'LA, he and a person', part: n }), d, ms, [r2(c.x), r2(keloGroup.position.y), r2(c.z)]); }
      if (seated || (i + turn) % 3) return;
      for (const it of near(m.x, m.z, 1)) { const d = S.depth(it, m.a, m.b, R_MAN); if (d > tol) hit(['pt', i, it.geo.uuid, it.i, Math.round(m.x / 2), Math.round(m.z / 2)].join('|'), () => ({ what: it.name || 'unnamed ' + it.geo.type, vehicle: 'LA person', how: m.p.walking ? 'LA person walking' : 'LA person standing', size: it.box.getSize(new THREE.Vector3()).toArray().map(r2), thing: it.box.getCenter(new THREE.Vector3()).toArray().map(r2) }), d, ms * 3, [r2(m.x), r2(m.y), r2(m.z)]); }
    });
    // cars
    cars.forEach((g, i) => {
      g.updateWorldMatrix(true, true);
      const e = g.matrixWorld.elements; let K = carK.get(g); if (!K) carK.set(g, K = { C: S.chordsOf(g), m: null }); if (!K.C) return;
      const moves = !K.m || Math.abs(K.m[12] - e[12]) + Math.abs(K.m[14] - e[14]) > 0.002; K.m = Array.from(e); if (!moves) return;
      const A = worldChords(K.C, g), name = g.userData.kuber ? 'Kuber' : 'LA car ' + i, x = e[12], z = e[14], at = [r2(x), r2(e[13]), r2(z)];
      const say = (what, it, h, how) => hit(['c', i, what, it ? it.geo.uuid + it.i : '', Math.round(x / 4), Math.round(z / 4)].join('|'), () => ({ what, vehicle: name, how, part: 'body', size: it ? it.box.getSize(new THREE.Vector3()).toArray().map(r2) : [0, 0, 0], thing: h.where ? h.where.toArray().map(r2) : at }), h.deep, ms, at);
      for (const it of near(x, z, K.C.r)) { const h = chordsIn(A, it); if (h) say(it.name || 'unnamed ' + it.geo.type, it, h, 'LA car and the town'); }
      cars.forEach((o, j) => { if (o === g || Math.hypot(o.matrixWorld.elements[12] - x, o.matrixWorld.elements[14] - z) > K.C.r * 2 + 1) return; for (const it of (o.__parts = o.__parts || partsOf(o))) { const h = chordsIn(A, it); if (h) say('LA car ' + j, null, h, 'LA car and car'); } });
      const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), bb = K.box || (K.box = (() => { const b = new THREE.Box3(), v = new THREE.Vector3(); K.C.chords.forEach(c => { b.expandByPoint(v.copy(c[0])); b.expandByPoint(v.copy(c[1])); }); return b; })()), k = Math.hypot(e[0], e[1], e[2]);
      for (const m of men) { if (Math.hypot(m.x - x, m.z - z) > K.C.r + 1) continue; const q = m.a.clone().applyMatrix4(inv), d = (Math.min(q.x - bb.min.x, bb.max.x - q.x, q.z - bb.min.z, bb.max.z - q.z) * k) + R_MAN; if (d > tol && m.y < 1.5) say('LA person', null, { deep: d, where: m.a }, 'LA car and person'); }
    });
  }
  // --- what he carries: his arms' load and the tool in his hand
  const loads = new WeakMap(); let items = [], itemsAt = -99;
  function carried(ms) {
    if (window.__noCarry || !keloGroup || !S.shown(keloGroup) || state.riding) return;
    const L = []; if (typeof carriedObject !== 'undefined' && carriedObject && S.shown(carriedObject)) L.push(['carried', carriedObject]); if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj && S.shown(keloHeldTool.obj)) L.push(['in his hand', keloHeldTool.obj]);
    if (!L.length || (typeof indoorTrip !== 'undefined' && indoorTrip.active && !indoorTrip.path) || (!keloSim.walking && !(indoorTrip.active && indoorTrip.path))) return;   // (at work a tool belongs in the work)
    for (const [how, g] of L) {
      g.updateWorldMatrix(true, true); let K = loads.get(g); if (!K) loads.set(g, K = { C: S.chordsOf(g) }); if (!K.C) continue;
      const e = g.matrixWorld.elements; if (S.frames - itemsAt > 7) { items = S.gather(e[12], e[14], 4); itemsAt = S.frames; }
      const A = worldChords(K.C, g);
      for (const it of items) { if (under(it.o, g) || under(it.o, keloGroup) || !S.shown(it.o)) continue; const h = chordsIn(A, it); if (h) hit(['h', how, it.geo.uuid, it.i, Math.round(e[12] / 2), Math.round(e[14] / 2)].join('|'), () => ({ what: it.name || 'unnamed ' + it.geo.type, how: 'what he has ' + how, part: g.name || (g.userData && g.userData.itemName) || '', size: it.box.getSize(new THREE.Vector3()).toArray().map(r2), thing: h.where.toArray().map(r2) }), h.deep, ms, [r2(keloGroup.position.x), r2(keloGroup.position.y), r2(keloGroup.position.z)]); }
    }
  }
  const frame = S.frame; S.frame = ms => { frame(ms); if (S.off) return; const t0 = S.real(); carried(ms); la(ms); S.cost += S.real() - t0; };
  const report = S.report; S.report = () => ({ ...report(), others: { people: P.watched, cars: P.cars, peopleMetres: Math.round(P.metres), townThings: seen } });
})();
