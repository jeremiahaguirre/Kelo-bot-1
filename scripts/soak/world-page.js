// In-page world-integrity sampler (evaluated in the game page). window.__wi
(() => {
  const W = window.__wi = { v: [], counts: {}, samples: 0, frames: 0, jumps: [], series: [], first: {} };
  const add = (rule, detail) => {
    W.counts[rule] = (W.counts[rule] || 0) + 1;
    if (!W.first[rule]) W.first[rule] = [];
    if (W.first[rule].length < 12) W.first[rule].push({ t: +((Date.now() - W.t0) / 3600000).toFixed(2), ...detail });
  };
  W.t0 = Date.now();
  // (who put an item model straight into the scene: kept on it for the building-object rule)
  if (typeof scene !== 'undefined' && scene && !scene.__wiAdd) { const sa = scene.add.bind(scene); scene.__wiAdd = true;
    scene.add = function (...os) { os.forEach(o => { if (o && o.userData && o.userData.itemName && !o.userData.__wiAddedBy) o.userData.__wiAddedBy = (new Error().stack || '').split('\n').slice(2, 8).map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/js\//, '(').slice(0, 90)).join(' < '); }); return sa(...os); }; }
  const fin = n => typeof n === 'number' && Number.isFinite(n);
  const r1 = n => Math.round(n * 10) / 10;
  const buildings = () => worldObstacles.filter(o => o.building && o.hw !== undefined && !o.interior);
  const typeOf = v => (typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null) || {};
  const inTown = (x, z) => x > TOWN.minX && x < TOWN.maxX && z > TOWN.minZ && z < TOWN.maxZ;
  // Ground a land vehicle may be on inside the town: a street (not a footpath), the parking yard or the scooter dock
  const driveOk = (x, z) => {
    if (typeof inParkingArea === 'function' && inParkingArea(x, z, 0.5)) return true;
    const r = typeof keloRoadAt === 'function' ? keloRoadAt(x, z, 0.3) : null;
    if (r && r.kind !== 'path') return true;
    if (typeof scooterDockSlots === 'function' && scooterDockSlots().some(s => Math.hypot(s[0] - x, s[1] - z) < 2)) return true;
    return false;
  };
  const awayLA = () => typeof laIsAway === 'function' && laIsAway();
  // Per-frame: jumps of Kelo and of vehicles (moved more than a body length in one frame)
  const last = { bot: null, veh: {}, t: performance.now() };
  const stk = () => (new Error().stack || '').split('\n').slice(3, 9).map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/js\//, '(').slice(0, 90)).join(' < ');
  // Every write to a vehicle's x/z or Kelo's position that moves it far in one go records who did it
  W.trapBot = () => {
    if (state.__botTrap) return; state.__botTrap = true;
    let bp = state.botPos;
    const wrap = o => { if (!o || o.__t) return o; let x = o.x, z = o.z; const sx = new Error(); Object.defineProperty(o, '__t', { value: true });
      Object.defineProperty(o, 'x', { configurable: true, enumerable: true, get: () => x, set: n => { if (Math.abs(n - x) > 4 && !awayLA()) add('kelo-set-jump', { d: r1(Math.abs(n - x)), from: [r1(x), r1(z)], toX: r1(n), riding: state.riding || null, by: stk() }); x = n; } });
      Object.defineProperty(o, 'z', { configurable: true, enumerable: true, get: () => z, set: n => { if (Math.abs(n - z) > 4 && !awayLA()) add('kelo-set-jump', { d: r1(Math.abs(n - z)), from: [r1(x), r1(z)], toZ: r1(n), riding: state.riding || null, by: stk() }); z = n; } });
      return o; };
    wrap(bp);
    Object.defineProperty(state, 'botPos', { configurable: true, enumerable: true, get: () => bp, set: o => { if (o && bp && Math.hypot(o.x - bp.x, o.z - bp.z) > 4 && !awayLA()) add('kelo-set-jump', { d: r1(Math.hypot(o.x - bp.x, o.z - bp.z)), from: [r1(bp.x), r1(bp.z)], to: [r1(o.x), r1(o.z)], riding: state.riding || null, by: stk(), obj: 1 }); bp = wrap(o); } });
  };
  W.trapV = v => {
    if (v.__trap) return; v.__trap = true;
    let x = v.x, z = v.z, lx = v.x, lz = v.z, st = '', mp = null;
    const chk = () => { const d = Math.hypot(x - lx, z - lz); const meshThere = mp && Math.hypot(mp[0] - x, mp[1] - z) < 2.5; if (d > 4 && !awayLA() && !meshThere) add('vehicle-set-jump', { name: v.name, d: r1(d), from: [r1(lx), r1(lz)], to: [r1(x), r1(z)], riding: state.riding === v.id, by: st }); lx = x; lz = z; st = ''; mp = null; };
    Object.defineProperty(v, 'x', { configurable: true, enumerable: true, get: () => x, set: n => { if (Math.abs(n - x) > 4 && !st) { st = stk(); const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]; mp = m ? [m.position.x, m.position.z] : null; } x = n; Promise.resolve().then(chk); } });
    Object.defineProperty(v, 'z', { configurable: true, enumerable: true, get: () => z, set: n => { if (Math.abs(n - z) > 4 && !st) { st = stk(); const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]; mp = m ? [m.position.x, m.position.z] : null; } z = n; Promise.resolve().then(chk); } });
  };
  const frameHook = () => {
    W.frames++;
    const nowT = performance.now(), fdt = Math.max(0.001, (nowT - last.t) / 1000); last.t = nowT;
    const lim = Math.max(4, 25 * fdt);   // 25 u/s (about 56 km/h) is faster than anything he drives here
    (state.vehicles || []).forEach(W.trapV); W.trapBot();
    const p = state.botPos;
    if (!fin(p.x) || !fin(p.z)) add('nan-kelo', { x: p.x, z: p.z });
    else {
      if (last.bot && !awayLA()) {
        const d = Math.hypot(p.x - last.bot.x, p.z - last.bot.z);
        if (d > lim) add('kelo-jump', { d: r1(d), from: [r1(last.bot.x), r1(last.bot.z)], to: [r1(p.x), r1(p.z)], riding: state.riding || null, indoor: !!(typeof indoorTrip !== 'undefined' && indoorTrip.active), act: String(state.actionTitle || '').slice(0, 60) });
      }
      last.bot = { x: p.x, z: p.z };
    }
    // What the player sees: Kelo's drawn root (keloGroup), not only his position in the game state
    if (typeof keloGroup !== 'undefined' && keloGroup && keloGroup.visible !== false && !awayLA()) {
      const g = keloGroup.position;
      if (fin(g.x) && fin(g.z)) {
        if (last.drawn) {
          const d = Math.hypot(g.x - last.drawn.x, g.z - last.drawn.z);
          W.drawnMax = Math.max(W.drawnMax || 0, d);
          if (d > lim) add('kelo-drawn-jump', { d: r1(d), from: [r1(last.drawn.x), r1(last.drawn.z)], to: [r1(g.x), r1(g.z)], ms: Math.round(fdt * 1000), riding: state.riding || null, act: String(state.actionTitle || '').slice(0, 60) });
        }
        last.drawn = { x: g.x, z: g.z };
      }
    } else last.drawn = null;
    for (const v of state.vehicles || []) {
      if (!fin(v.x) || !fin(v.z)) { add('nan-vehicle', { id: v.name, x: v.x, z: v.z }); continue; }
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m) { delete last.veh[v.id]; continue; }
      const l = last.veh[v.id], q = m.position;
      // the drawn vehicle moving faster than anything drives here = a visible jump
      if (l && l.m === m && !awayLA() && m.visible !== false) { const d = Math.hypot(q.x - l.x, q.z - l.z); if (d > lim) add('vehicle-jump', { name: v.name, d: r1(d), from: [r1(l.x), r1(l.z)], to: [r1(q.x), r1(q.z)], riding: state.riding === v.id }); }
      last.veh[v.id] = { x: q.x, z: q.z, m };
    }
  };
  if (typeof keloFrameHooks !== 'undefined') keloFrameHooks.push({ fn: frameHook });
  else { const f = () => { try { frameHook(); } catch (e) {} requestAnimationFrame(f); }; requestAnimationFrame(f); }
  // Trees: remember each tree's place; instanced tree meshes: their count and matrices
  const treeMeshes = () => { const out = []; scene.traverse(o => { if (o.isInstancedMesh && /tree|fir|pine|crown|trunk|foliage|conifer|spruce|birch|aspen|cotton|leaf|canopy/i.test(o.name + ' ' + (o.parent && o.parent.name))) out.push(o); }); return out; };
  const hashArr = a => { let h = 0; for (let i = 0; i < a.length; i += 7) h = (h * 31 + Math.round(a[i] * 100)) | 0; return h; };
  W.treeBase = null;
  // Anything that turns up inside a town building after the start (not Kelo, not what was there at the start)
  const box3 = new THREE.Box3(), ctr = new THREE.Vector3(), sz = new THREE.Vector3();
  W.inside0 = null;
  const insideScan = () => {
    const B = buildings().filter(o => o.building !== 'workshop' && o.building !== true);
    const found = [];
    for (const top of scene.children) {
      if (top === keloGroup || !top.visible || top.name === 'chunkProxies') continue;
      const list = top.isGroup && top.children.length > 0 && top.children.length < 400 && !top.position.lengthSq() ? top.children : [top];
      for (const o of list) {
        if (!o.visible || o === keloGroup) continue;
        box3.setFromObject(o); if (box3.isEmpty()) continue;
        box3.getCenter(ctr); box3.getSize(sz);
        if (!Number.isFinite(ctr.x) || Math.max(sz.x, sz.z) > 40) continue;
        for (const b of B) if (obstacleProbe(b, ctr.x, ctr.z).d < -0.4) found.push({ b: b.building, uuid: o.uuid, name: (o.name || o.type) + (o.parent !== scene ? '<' + (o.parent.name || 'group') : ''), at: [r1(ctr.x), r1(ctr.z)], size: [r1(sz.x), r1(sz.y), r1(sz.z)], ud: Object.keys(o.userData || {}).slice(0, 5).join(','), item: (o.userData && o.userData.itemName) || undefined, by: (o.userData && o.userData.__wiAddedBy) || undefined, bot: state.botPos ? [r1(state.botPos.x), r1(state.botPos.z)] : null });
      }
    }
    return found;
  };
  W.sample = () => {
    W.samples++;
    try {
      if (W.samples % 6 === 1) {
        const f = insideScan();
        if (!W.inside0) W.inside0 = new Set(f.map(x => x.uuid));
        else for (const x of f) if (!W.inside0.has(x.uuid)) { W.inside0.add(x.uuid); add('object-appeared-in-building', x); }
      }
    } catch (e) { add('scan-error', { e: String(e).slice(0, 120) }); }
    const away = awayLA();
    const B = buildings();
    const indoor = typeof indoorTrip !== 'undefined' && indoorTrip.active;
    // 1. Kelo inside a building's footprint without being on an indoor visit
    const p = state.botPos;
    if (!away) for (const o of B) {
      const d = obstacleProbe(o, p.x, p.z).d;
      if (d < -0.25 && !indoor) add('kelo-in-building', { b: o.building, d: r1(d), at: [r1(p.x), r1(p.z)], riding: state.riding || null, act: String(state.actionTitle || '').slice(0, 60) });
    }
    // 2. Vehicles (state and drawn mesh) inside a building's footprint; land vehicles on town ground that is not a street
    for (const v of state.vehicles || []) {
      const T = typeOf(v), m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      const pts = [[v.x, v.z, 'state']];
      if (m && m.visible !== false) pts.push([m.position.x, m.position.z, 'mesh']);
      if (m && (!fin(m.position.x) || !fin(m.position.y) || !fin(m.position.z))) add('nan-vehicle-mesh', { name: v.name });
      if (m && Math.hypot(m.position.x - v.x, m.position.z - v.z) > 2 && state.riding !== v.id) add('vehicle-mesh-off-state', { name: v.name, st: [r1(v.x), r1(v.z)], mesh: [r1(m.position.x), r1(m.position.z)] });
      if (away && state.riding === v.id) continue;
      for (const [x, z, src] of pts) for (const o of B) {
        const d = obstacleProbe(o, x, z).d;
        if (d < -0.3) add('vehicle-in-building', { name: v.name, b: o.building, src, d: r1(d), at: [r1(x), r1(z)], riding: state.riding === v.id });
      }
      // The town rule (Jeremiah 2026-12-15): no motor vehicle in town ever; bikes and the e-scooter may use
      // the footpaths. inTownNoVehicles(x, z, pad, small) is the game's own zone when it has one.
      const small = v.kind === 'bike' || v.kind === 'scooter';
      if (typeof inTownNoVehicles === 'function' && (T.mode === 'land' || T.mode === 'snow')) {
        if (inTownNoVehicles(v.x, v.z, 0, small)) add(small ? 'small-vehicle-off-footpath-in-town' : (state.riding === v.id ? 'motor-vehicle-driven-in-town' : 'motor-vehicle-parked-in-town'), { name: v.name, at: [r1(v.x), r1(v.z)] });
      } else if (T.mode === 'land' || T.mode === 'snow' || !T.mode) {
        if (inTown(v.x, v.z)) add(state.riding === v.id ? 'vehicle-driven-in-town' : 'vehicle-parked-in-town', { name: v.name, at: [r1(v.x), r1(v.z)] });
        if (inTown(v.x, v.z) && !driveOk(v.x, v.z)) add(state.riding === v.id ? 'driving-off-street-in-town' : 'vehicle-off-street-in-town', { name: v.name, at: [r1(v.x), r1(v.z)] });
      }
    }
    // Stuck: heading somewhere more than 1 u away and not 0.5 u nearer in 60 game seconds (routine named).
    // (not during a visit inside or an indoor trip: seated there, his target is his own pin outside)
    {
      const tp = state.targetPos, now = Date.now(), K = W.stuck = W.stuck || {};
      const inside = (typeof interiorVisitNow !== 'undefined' && interiorVisitNow) || (typeof indoorTrip !== 'undefined' && indoorTrip.active);
      const want = tp && !state.isSleeping && !away && !inside && Math.hypot(tp.x - p.x, tp.z - p.z) > 1 ? Math.hypot(tp.x - p.x, tp.z - p.z) : null;
      if (want === null) K.since = null;
      else if (K.since === null || K.since === undefined || want < K.best - 0.5 || !K.tp || K.tp.x !== tp.x || K.tp.z !== tp.z) { K.since = now; K.best = want; K.tp = { x: tp.x, z: tp.z }; K.told = false; }
      else if (now - K.since > 60000 && !K.told) { K.told = true; add(state.riding ? 'vehicle-stuck' : 'kelo-stuck', { at: [r1(p.x), r1(p.z)], to: [r1(tp.x), r1(tp.z)], riding: state.riding || null, routine: String(state.moodTitle || '').slice(0, 70) }); }
    }
    // 3. Trees
    const vt = typeof valleyTrees !== 'undefined' ? valleyTrees : [];
    const seen = new Set();
    for (const t of vt) {
      const g = t.group; if (!g) continue;
      const k = r1(g.position.x) + ',' + r1(g.position.z);
      if (seen.has(k) && g.parent) add('tree-duplicate', { id: t.id, at: k });
      seen.add(k);
      if (!fin(g.position.x) || !fin(g.position.y) || !fin(g.position.z)) add('tree-nan', { id: t.id });
      W.first.treePos = W.first.treePos || {};
      const was = W.first.treePos[t.id];
      if (!was) W.first.treePos[t.id] = [g.position.x, g.position.y, g.position.z, !!g.parent];
      else if (Math.hypot(was[0] - g.position.x, was[2] - g.position.z) > 0.05 && g.parent) add('tree-moved', { id: t.id, from: [r1(was[0]), r1(was[2])], to: [r1(g.position.x), r1(g.position.z)] });
    }
    const tm = treeMeshes();
    const now = {};
    for (const m of tm) {
      const key = m.name + '#' + m.uuid.slice(0, 6);
      const a = m.instanceMatrix.array;
      let nan = false; for (let i = 0; i < m.count * 16; i++) if (!Number.isFinite(a[i])) { nan = true; break; }
      if (nan) add('tree-instance-nan', { mesh: m.name });
      now[key] = { n: m.count, h: hashArr(a.subarray(0, m.count * 16)), vis: m.visible && (!m.parent || m.parent.visible) };
    }
    if (!W.treeBase) W.treeBase = { set: now, toggles: {}, changes: {} };
    else {
      for (const k in now) {
        const b = W.treeBase.set[k];
        if (!b) { add('tree-mesh-new', { mesh: k, n: now[k].n }); W.treeBase.set[k] = now[k]; continue; }
        if (b.n !== now[k].n || b.h !== now[k].h) { W.treeBase.changes[k] = (W.treeBase.changes[k] || 0) + 1; add('tree-instances-changed', { mesh: k, n: [b.n, now[k].n] }); }
        if (b.vis !== now[k].vis) W.treeBase.toggles[k] = (W.treeBase.toggles[k] || 0) + 1;
        W.treeBase.set[k] = now[k];
      }
      for (const k in W.treeBase.set) if (!now[k]) { add('tree-mesh-gone', { mesh: k }); delete W.treeBase.set[k]; }
    }
    // 4. NaN anywhere in the scene's object positions; counts that could grow without bound
    let objs = 0, meshes = 0, nanObj = 0;
    scene.traverse(o => { objs++; if (o.isMesh) meshes++; const q = o.position; if (!Number.isFinite(q.x) || !Number.isFinite(q.y) || !Number.isFinite(q.z)) { nanObj++; if (nanObj < 3) add('nan-object', { name: o.name || o.type, parent: o.parent && o.parent.name }); } });
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : -1;
    const info = renderer.info.memory;
    W.series.push({ h: +((Date.now() - W.t0) / 3600000).toFixed(2), day: worldNow().day, objs, meshes, geo: info.geometries, tex: info.textures, heap: mem, veh: (state.vehicles || []).length, ss: JSON.stringify(state).length, away });
    if (W.series.length > 4000) W.series.splice(0, 2000);
    return { objs, meshes, geo: info.geometries, tex: info.textures, heap: mem, counts: W.counts, frames: W.frames, day: worldNow().day, bot: [r1(p.x), r1(p.z)], riding: state.riding || null, act: String(state.actionTitle || '').slice(0, 50) };
  };
})();
