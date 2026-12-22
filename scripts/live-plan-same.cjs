// The turn planner (js/manoeuvre.js), this checkout against an older one, in the real game: random turns for every land
// machine among everything that stands in the valley. Each plan is made by the old code at once, by the new code at once
// and by the new code a slice at a time, and must be the same pose for pose; then the ms of the frame that asks.
//   node scripts/live-plan-same.cjs <siteDir> [oldRef=origin/main] [turns=200] [seed=1]
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const { serve, boot } = require('./perf-lib.cjs');
const root = path.join(__dirname, '..'), REF = process.argv[3] || 'origin/main', TURNS = Number(process.argv[4] || 200), SEED = Number(process.argv[5] || 1);
const now = f => fs.readFileSync(path.join(root, f), 'utf8'), was = f => execFileSync('git', ['show', `${REF}:${f}`], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 });
// (each in a scope of its own, without the hooks into the game's route planner and frame loop)
const pack = src => `(() => { const findPath = null, keloEveryFrame = null, state0 = 0;\n${src}\nreturn { manDistMap, manPlan, manPlanJob, manLoop, manHardGrid, manRouteTarget }; })()`;
const fn = (src, name) => src.match(new RegExp(`^function ${name}\\([\\s\\S]*?\\n    \\}`, 'm'))[0];
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, width: 320, height: 200, settle: 1000 });
  const cdp = await page.context().newCDPSession(page);
  const put = await cdp.send('Runtime.evaluate', { expression: `var __was = ${pack(was('js/manoeuvre.js'))}, __now = ${pack(now('js/manoeuvre.js'))}; ${fn(was('js/scene.js'), 'pathBlockedGrid').replace('pathBlockedGrid(', '__wasGrid(')}\nvar __nowGrid = pathBlockedGrid; 0` });
  if (put.exceptionDetails) throw new Error(put.exceptionDetails.exception.description);
  const out = await page.evaluate(({ TURNS, SEED }) => {
    let s = SEED >>> 0; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const kinds = Object.keys(DRV_WIDTH_M), mesh = new THREE.Group(); mesh.add(new THREE.Mesh(new THREE.BoxGeometry(8, 3, 3)));
    const keep = state.vehicles, R = { turns: 0, planned: 0, none: 0, wrong: [], maps: 0, mapWrong: 0, loops: 0, loopWrong: 0, slices: [], hash: 0 }, T = {};
    const time = (k, f) => { const t = performance.now(), r = f(); (T[k] = T[k] || []).push(performance.now() - t); return r; };
    const note = x => { for (let i = 0; i < x.length; i++) R.hash = Math.imul(R.hash, 31) + x.charCodeAt(i) | 0; };
    const T0 = performance.now();
    for (let i = 0; i < TURNS && performance.now() - T0 < 50000; i++) {
      const kind = kinds[i % kinds.length], v = { id: 'zz' + kind, name: 'test ' + kind, kind, x: 0, z: 0, rotY: 0 };
      vehicleMeshes[v.id] = mesh; state.vehicles = [...keep, v];
      const len = 2 + rnd() * 9, me = { v, kind, len, wid: DRV_WIDTH_M[kind] * 1.6, half: DRV_WIDTH_M[kind] * 0.8, tracked: DRV_TRACKED.has(kind), turnR: Math.max(2.2, len * 0.62), cx: 0 };
      const a = { x: PATH_MIN_X + 5 + rnd() * (PATH_COLS * PATH_CELL - 10), z: PATH_MIN_Z + 5 + rnd() * (PATH_ROWS * PATH_CELL - 10), h: rnd() * 6.28 }, d = rnd() * 22, w = rnd() * 6.28;
      const g = { x: a.x + Math.sin(w) * d, z: a.z + Math.cos(w) * d, h: i % 9 ? rnd() * 6.28 : null }, o = { tol: i % 2 ? 1.5 : 0.5, tolH: i % 2 ? 0.45 : 0.08, maxExp: 12000, maxMs: 1e9 };
      R.turns++;
      const p0 = JSON.stringify(time('was whole plan', () => __was.manPlan(a, g, me, o))), p1 = JSON.stringify(time('new whole plan', () => __now.manPlan(a, g, me, o)));
      const wasAsk = time('was asking frame', () => { __was.manLoop(a, g, me); return __was.manPlanJob(a, g, me, o).step(12); });
      const share = {}, job = time('new asking frame', () => { __now.manLoop(a, g, me, share); return __now.manPlanJob(a, g, me, o, share); });
      let r, n = 0; do { r = time('new slice', () => job.step(12)); n++; } while (!r.done && n < 1e5);
      const p2 = JSON.stringify(r.traj); R.slices.push(n); note(p0 || 'null');
      if (p0 === 'null') R.none++; else R.planned++;
      if (p0 !== p1 || p0 !== p2) R.wrong.push({ kind, a, g, p0: String(p0).slice(0, 150), p1: String(p1).slice(0, 150), p2: String(p2).slice(0, 150) });
      const l0 = JSON.stringify(__was.manLoop(a, g, me)), l1 = JSON.stringify(__now.manLoop(a, g, me)); if (l0 !== 'null') R.loops++; if (l0 !== l1) R.loopWrong++;
      const hard = time('hard grid', () => __now.manHardGrid(g, a, me)), m0 = time('was map', () => __was.manDistMap(g, hard, null)), m1 = time('new map', () => __now.manDistMap(g, hard, null));
      time('widen', () => drvDilate(hard, 1));
      R.maps++; for (let c = 0; c < m0.length; c++) if (m0[c] !== m1[c]) { R.mapWrong++; break; }
    }
    // the walking grid: every obstacle as it stands, some moved, some turned, some taken away
    R.grids = 0; R.gridWrong = 0; R.obstacles = worldObstacles.length; const riding = state.riding, all = worldObstacles; state.riding = null;
    for (let i = 0; i < 120; i++) {
      const p = () => ({ x: PATH_MIN_X + 2 + rnd() * (PATH_COLS * PATH_CELL - 4), z: PATH_MIN_Z + 2 + rnd() * (PATH_ROWS * PATH_CELL - 4) }), near = all[Math.floor(rnd() * all.length)];
      const to = i % 3 ? p() : { x: near.x, z: near.z }, from = i % 4 ? p() : { x: near.x + near.r * 0.9, z: near.z }, o = all[Math.floor(rnd() * all.length)], was = { ...o };
      if (i % 2) { o.x += rnd() * 4 - 2; if (o.hw !== undefined && i % 6 === 1) o.rot = rnd() * 3; if (i % 10 === 3) o.r *= 1.2; }
      worldObstacles = i % 5 ? all : all.filter(() => rnd() > 0.1);
      const g0 = time('was walking grid', () => __wasGrid(to, from)), g1 = time('new walking grid', () => __nowGrid(to, from));
      R.grids++; for (let c = 0; c < g0.length; c++) if (g0[c] !== g1[c]) { R.gridWrong++; break; }
      for (const k in o) if (!(k in was)) delete o[k]; Object.assign(o, was); worldObstacles = all;
    }
    state.riding = riding;
    state.vehicles = keep;
    const stat = l => { l.sort((x, y) => x - y); return { n: l.length, median: +l[l.length >> 1].toFixed(1), p95: +l[Math.floor(l.length * 0.95)].toFixed(1), worst: +l[l.length - 1].toFixed(1) }; };
    R.wrongPlans = R.wrong.length; R.wrong = R.wrong.slice(0, 3); R.slices = stat(R.slices); R.ms = Object.fromEntries(Object.entries(T).map(([k, l]) => [k, stat(l)]));
    return R;
  }, { TURNS, SEED });
  console.log(JSON.stringify(out, null, 1)); console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close(); process.exit(out.wrongPlans || out.gridWrong || out.mapWrong || out.loopWrong || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
