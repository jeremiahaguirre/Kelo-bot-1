// The driving grid and the route searches, this checkout against an older one, in the real game: random ground edits
// (dug earth, graded roads, hills, dig sites, lake fills, blasts), each followed by a cell-for-cell compare of the
// ground grid and its widened copies with a whole rebuild; then random routes on foot and for every land machine,
// point for point.
//   node scripts/live-drive-grid.cjs <siteDir> [oldRef=origin/main] [edits=60] [routes=200] [seed=1]
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { serve, boot } = require('./perf-lib.cjs');
const root = path.join(__dirname, '..'), REF = process.argv[3] || 'origin/main';
const EDITS = Number(process.argv[4] || 60), ROUTES = Number(process.argv[5] || 200), SEED = Number(process.argv[6] || 1);
const now = f => fs.readFileSync(path.join(root, f), 'utf8'), was = f => execFileSync('git', ['show', `${REF}:${f}`], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
// One top-level function's text (they all end in a line of four spaces and a brace)
const fn = (src, name) => { const m = src.match(new RegExp(`^function ${name}\\([\\s\\S]*?\\n    \\}`, 'm')); if (!m) throw new Error('no ' + name); return m[0]; };
const NAMES = { 'js/driving.js': ['drvTerrain', 'drvDilate', 'drvFindPath'], 'js/scene.js': ['segmentClear', 'pathLegSearch', 'findPath'] };
const set = (read, tag) => Object.entries(NAMES).flatMap(([f, l]) => l.map(n => fn(read(f), n).replace(new RegExp(`\\b${n}\\(`, 'g'), `${tag}_${n}(`))).join('\n');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: 320, height: 200, settle: 1000 });
  // (in the page's own global scope, through the debugger: the game's CSP allows no inline script)
  const cdp = await page.context().newCDPSession(page);
  const put = await cdp.send('Runtime.evaluate', { expression: 'var segmentClearNear = [];\n' + set(was, 'was') + '\n' + set(now, 'now') + '\n0' });
  if (put.exceptionDetails) throw new Error(put.exceptionDetails.exception.description);
  const out = await page.evaluate(({ EDITS, ROUTES, SEED }) => {
    let s = SEED >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const on = () => ({ x: PATH_MIN_X + 1 + rnd() * (PATH_COLS * PATH_CELL - 2), z: PATH_MIN_Z + 1 + rnd() * (PATH_ROWS * PATH_CELL - 2) });
    const R = { edits: 0, gridWrong: 0, wideWrong: 0, cellsSet: [], updateMs: [], rebuildMs: [], routes: 0, routeWrong: [], kinds: {}, partial: 0, wasMs: [], nowMs: [] };
    const wide = new Map();
    // --- the grid ---
    const whole = () => { const g0 = drvTerrainGrid, k0 = drvTerrainKey, w0 = [...drvWide]; drvTerrainGrid = null; const t = performance.now(), g = was_drvTerrain(); R.rebuildMs.push(performance.now() - t); drvTerrainGrid = g0; drvTerrainKey = k0; drvWide.clear(); w0.forEach(([k, v]) => drvWide.set(k, v)); return g; };
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
    drvTerrain(); for (const k of [1, 2, 3]) drvTerrainWide(k);
    const acts = {
      dig: () => { const p = on(); for (let i = 0; i < 6; i++) earthAdd(p.x + rnd() * 3, p.z + rnd() * 3, 1 + rnd() * 3, -0.5 - rnd()); },
      pile: () => { const p = on(); earthPile(p.x, p.z, 5 + rnd() * 30, 1.5 + rnd() * 2); },
      road: () => { const p = on(), a = rnd() * 6.28, L = 10 + rnd() * 30; const e = { id: 'r' + rnd(), type: 'road', x: p.x, z: p.z, toX: p.x + Math.cos(a) * L, toZ: p.z + Math.sin(a) * L, width: 5.6 }; state.worldEdits.push(e); e.grade = { done: 0, h0: 0.5 + rnd() * 3, h1: rnd() * 3, side: 1, wr: Array.from({ length: 24 }, () => rnd() * 0.5) }; gradeDirty(); },
      pass: () => { const l = state.worldEdits.filter(e => e.grade && e.grade.done < 2); if (l.length) { l[0].grade.done++; gradeDirty(); } },
      hill: () => { const p = on(); state.worldEdits.push({ id: 'h' + rnd(), type: 'hill', x: p.x, z: p.z, r: 2 + rnd() * 6, h: 1 + rnd() * 4 }); },
      site: () => { const p = on(); state.digSites.push({ id: 'd' + rnd(), x: p.x, z: p.z, depth: rnd() * 3, dirt: rnd() * 8 }); state.worldEdits.push({ id: 'n' + rnd(), type: 'note', x: p.x, z: p.z }); },
      fill: () => { const f = { id: 'f' + rnd(), x: -40 + rnd() * 80, z: 10.6, r: 3, volume: 5 + rnd() * 200 }; state.landFills.push(f); state.worldEdits.push({ id: 'n' + rnd(), type: 'note', x: 0, z: 0 }); },
      farm: () => { const L = state.farm && state.farm.land; if (L) { state.farm.site = state.farm.site || FARM_SITE_CANDIDATES[Math.floor(rnd() * 2)]; L.lane = rnd(); L.graded = rnd(); } state.worldEdits.push({ id: 'n' + rnd(), type: 'note', x: 0, z: 0 }); },
      undo: () => { if (state.worldEdits.length) { state.worldEdits.splice(Math.floor(rnd() * state.worldEdits.length), 1); gradeDirty(); if (typeof earthVersion !== 'undefined') earthVersion++; } }
    };
    const names = Object.keys(acts);
    for (let i = 0; i < EDITS; i++) {
      const n = 1 + Math.floor(rnd() * 2); for (let j = 0; j < n; j++) acts[names[Math.floor(rnd() * names.length)]]();
      drvKeyAt = 0; drvKeyLast = 'edit' + i; drvTerrainKey = ''; drvKeyAt = performance.now() + 1e7;
      const t = performance.now(), g = drvTerrain(); R.updateMs.push(performance.now() - t);
      const ref = whole(); R.edits++; R.cellsSet.push(ref.reduce((a, b) => a + b, 0));
      if (diff(g, ref)) R.gridWrong++;
      for (const k of [1, 2, 3]) if (diff(drvTerrainWide(k), was_drvDilate(ref, k))) R.wideWrong++;
    }
    // --- routes ---
    const keep = { dec: decideNextAction, pos: state.botPos, riding: state.riding, mode: state.ridingMode, vehicles: state.vehicles };
    const say = r => JSON.stringify([r, currentPathPartial]);
    const swap = { drvFindPath, segmentClear, pathLegSearch, drvDilate };
    const run = (tag, f) => { for (const n in swap) window[n] = window[tag + '_' + n]; try { const t = performance.now(), r = f(); R[tag + 'Ms'].push(performance.now() - t); return r; } finally { for (const n in swap) window[n] = swap[n]; } };
    const far = () => ({ x: -250 + rnd() * 700, z: -500 + rnd() * 505 });
    for (let i = 0; i < ROUTES; i++) {
      const a = i % 5 ? on() : far(), b = i % 4 ? on() : far();
      const one = tag => run(tag, () => { currentPathPartial = false; return say(window[tag + '_findPath'](a, b)); });
      const first = i % 2 ? 'was' : 'now', r1 = one(first), r2 = one(first === 'was' ? 'now' : 'was');
      R.routes++; if (currentPathPartial) R.partial++; R.kinds.walk = (R.kinds.walk || 0) + 1;
      if (r1 !== r2) R.routeWrong.push({ kind: 'walk', a, b, r1: r1.slice(0, 200), r2: r2.slice(0, 200) });
    }
    const kinds = Object.keys(DRV_WIDTH_M), mesh = new THREE.Group(); mesh.add(new THREE.Mesh(new THREE.BoxGeometry(8, 3, 3)));
    for (let i = 0; i < ROUTES; i++) {
      const kind = kinds[i % kinds.length], v = { id: 'zz' + kind, name: 'test ' + kind, kind, x: 0, z: 0, rotY: 0 };
      vehicleMeshes[v.id] = mesh; state.vehicles = [...keep.vehicles, v];
      const len = 4 + rnd() * 9; drvDims[v.id] = { v, kind, len, wid: DRV_WIDTH_M[kind] * 1.6, half: DRV_WIDTH_M[kind] * 0.8, tracked: DRV_TRACKED.has(kind), turnR: Math.max(2.2, len * 0.62), cx: 0 };
      state.riding = v.id; state.ridingMode = 'land'; state.botRotY = rnd() * 6.28;
      const a = on(), b = on(); state.botPos = { x: a.x, y: 0, z: a.z };
      const one = tag => run(tag, () => { Object.assign(drvState, { blockedFor: null, saidBlocked: false, turnSpot: null }); currentPathPartial = false; return say(window[tag + '_drvFindPath'](a, b)); });
      const first = i % 2 ? 'was' : 'now', r1 = one(first), r2 = one(first === 'was' ? 'now' : 'was');
      R.routes++; if (currentPathPartial) R.partial++; R.kinds[kind] = (R.kinds[kind] || 0) + 1;
      if (r1 !== r2) R.routeWrong.push({ kind, a, b, r1: r1.slice(0, 200), r2: r2.slice(0, 200) });
    }
    const stat = l => { l.sort((x, y) => x - y); return { median: +l[l.length >> 1].toFixed(1), p95: +l[Math.floor(l.length * 0.95)].toFixed(1), worst: +l[l.length - 1].toFixed(1) }; };
    for (const k of ['updateMs', 'rebuildMs', 'wasMs', 'nowMs']) R[k] = stat(R[k]);
    R.cellsSet = [Math.min(...R.cellsSet), Math.max(...R.cellsSet)]; const wrong = R.routeWrong.length; R.routeWrong = R.routeWrong.slice(0, 3); R.wrongRoutes = wrong;
    return R;
  }, { EDITS, ROUTES, SEED });
  console.log(JSON.stringify(out, null, 1)); console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close(); process.exit(out.gridWrong || out.wideWrong || out.wrongRoutes || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
