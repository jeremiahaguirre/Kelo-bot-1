'use strict';
// He finds his way round the farm's wire: the pasture's fence is a hundred metres long and only its gate lets him out, a parked
// tractor's front wheels make a pocket, and the hen run's gate folds back against its fence (js/farm2view.js, js/farmland.js)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), THREE = require('three');
const { createGameContext, runInCtx } = require('./harness');
const JS = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const probe = (o, x, z) => { if (o.hw === undefined) return { d: Math.hypot(x - o.x, z - o.z) - o.r }; const dx = Math.abs(x - o.x) - o.hw, dz = Math.abs(z - o.z) - o.hd; return { d: Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dz)) }; };
function farm(worldObstacles, site = 0) {
  const clear = (ax, az, bx, bz, t) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3); for (let i = 1; i <= n; i++) if (worldObstacles.some(o => !(t && o.hw === undefined && probe(o, t.x, t.z).d < 0.55) && probe(o, ax + (bx - ax) * i / n, az + (bz - az) * i / n).d < 0.55)) return false; return true; };
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js'], { findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: clear, worldObstacles, obstacleProbe: probe, KELO_RADIUS: 0.55, currentPathPartial: false });
  runInCtx(ctx, `globalThis.getAnalyticalGroundHeight = () => 0; state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.land.lane = 1; state.farm.land.fenced = 1;`);
  return { ctx, way: (a, b) => JSON.parse(runInCtx(ctx, `JSON.stringify(farmPathInside(${JSON.stringify(a)}, ${JSON.stringify(b)}))`)), at: (x, d) => JSON.parse(runInCtx(ctx, `JSON.stringify(farmWorld(${x}, ${d}))`)), pasture: JSON.parse(runInCtx(ctx, 'JSON.stringify(FARM2_LAYOUT.pasture)')) };
}
const src = JS('farm2models.js'), f0 = src.indexOf('function farm2FenceMesh('), f1 = src.indexOf('\n    }\n', f0) + 6;
const mesh = vm.runInNewContext(src.slice(f0, f1) + '\nfarm2FenceMesh', { THREE, Math, FARM_U: 1.6, farmMat: () => new THREE.MeshBasicMaterial(), getAnalyticalGroundHeight: () => 0, farm2Bounds() {} });
const boxes = lines => lines.map(([ax, az, bx, bz]) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, hw: Math.abs(bx - ax) / 2 + 0.05, hd: Math.abs(bz - az) / 2 + 0.05, farmFence: true }));

test('out of the pasture he goes by its gate, however far off that is, and the planner knows all of the wire that is drawn', () => {
  for (const site of [0, 1]) {
    const obs = [], F = farm(obs, site), P = F.pasture, c = [[P.x0, P.d0], [P.x0, P.d1], [P.x1, P.d1], [P.x1, P.d0], [P.x0, P.d0]].map(q => F.at(...q)), gate = F.at(P.gateX, P.d0);
    const g = mesh([0, 1, 2, 3].map(i => [c[i].x, c[i].z, c[i + 1].x, c[i + 1].z]), { gaps: [{ x: gate.x, z: gate.z, r: 3.5 }] });
    assert.ok(g.userData.lines.length === 5, `five straight pieces of wire, ${g.userData.lines.length}`); obs.push(...boxes(g.userData.lines));
    const from = F.at((P.x0 + P.x1) / 2, (P.d0 + P.d1) / 2), to = F.at(P.x1 + 2, (P.d0 + P.d1) / 2), way = [from, ...F.way(from, to)];
    let through = 0, byGate = false; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.1); for (let k = 0; k <= n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; if (obs.some(o => probe(o, x, z).d < 0.3)) through++; if (Math.hypot(x - gate.x, z - gate.z) < 6) byGate = true; } }
    assert.equal(through, 0, 'nowhere nearer the wire than his body'); assert.ok(byGate, 'by the gate');
  }
  const view = JS('farm2view.js'); assert.match(view, /farm2FenceBoxes\.push\(\.\.\.\(o\.userData\.lines \|\| \[\]\)\.map\(farm2FenceBox\)\)/); assert.match(view, /keloEveryFrame\(farm2FenceSolidFrame\)/);
});
test('from a pocket whose own square is free but whose way out is narrow he finds the way', () => {
  const obs = [], F = farm(obs), p = F.at(40, 30);
  const G = () => JSON.parse(runInCtx(F.ctx, 'farmPathBlocked(); JSON.stringify([farmPathGrid.x0, farmPathGrid.z0, farmPathGrid.cell])'));
  const [x0, z0, cell] = G(), k = { x: x0 + (Math.floor((p.x - x0) / cell) + 0.5) * cell, z: z0 + (Math.floor((p.z - z0) / cell) + 0.5) * cell };
  // three sides shut, the fourth 1.4 wide
  obs.push({ x: k.x + 1.4, z: k.z, hw: 0.3, hd: 2 }, { x: k.x - 1, z: k.z - 1.2, hw: 2.4, hd: 0.3 }, { x: k.x - 1, z: k.z + 1.2, hw: 2.4, hd: 0.3 }, { x: k.x - 2.2, z: k.z - 1, hw: 1.2, hd: 0.3 }, { x: k.x - 2.2, z: k.z + 1, hw: 1.2, hd: 0.3 });
  const to = { x: k.x + 12, z: k.z }, way = F.way(k, to); assert.ok(way.length > 1, 'no straight line through the wall'); assert.ok(way[0].x < k.x + 0.3, 'out by the open side');
});
test('the hen run gate folds back flat against the fence and does not fall shut on him', () => {
  const s = JS('farm2view.js'), a = s.indexOf('const FARM2_RUN_GATE ='), b = s.indexOf('function farm2RunGateAt'), c = s.indexOf('let farm2RunGateT = 0'), d = s.indexOf('if (typeof keloEveryFrame', c); let now = 0;
  const ctx = vm.createContext({ THREE, Math, FARM_U: 1.6, performance: { now: () => now }, state: { botPos: { x: 0, z: 5 }, riding: null }, keloSim: { walking: true } }); vm.runInContext(s.slice(a, b) + s.slice(c, d) + '\nthis.R = farm2RunGate; this.frame = farm2RunGateFrame;', ctx);
  const R = ctx.R, L = 3.4; R.leaf = new THREE.Group(); R.leaf.parent = {}; R.leaf.position.set(-1.6, 0, 0); R.at = { x: 0, z: 0, hx: -1.7, hz: 0, len: L }; const run = (x, z, n = 1) => { for (let i = 0; i < n; i++) { now += 33; ctx.state.botPos = { x, z }; ctx.frame(); } };
  for (let z = 5; z > -1; z -= 0.12) run(0, z); run(0, -1, 30); assert.ok(R.a > 2.9, `folded back, ${R.a}`);
  assert.ok(Math.abs(Math.sin(R.a) * L) < 0.5, 'flat against the wire'); run(-3, -1.5, 90); assert.ok(R.a > 2.9, 'he stands in its swing: it stays'); run(-3, -9, 90); assert.equal(R.a, 0, 'shut behind him');
});
test('to a spot against the far side of a truck, or just under its tail, he walks round it', () => {
  for (const site of [0, 1]) for (const off of [0, 0.3, 0.6, 0.9, 1.2]) for (const deep of [0, 0.5]) {   // (however the squares fall)
    const obs = [], F = farm(obs, site), p = F.at(40, 30); p.x += off;
    for (let x = -4; x <= 4; x += 0.25) for (let z = -1.75; z <= 1.75; z += 0.25) obs.push({ x: p.x + x, z: p.z + z, r: -0.25, drawn: true });   // (js/solid.js: a drawn thing as small circles)
    const from = { x: p.x - 4.7, z: p.z }, to = { x: p.x + 4.15 - deep, z: p.z }, way = [from, ...F.way(from, to)];
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 20; k++) { const x = way[i - 1].x + (way[i].x - way[i - 1].x) * k / 20 - p.x, z = way[i - 1].z + (way[i].z - way[i - 1].z) * k / 20 - p.z; assert.ok(x > 2.4 || Math.max(Math.abs(x) - 4, Math.abs(z) - 1.75) > 0.1, `through it at ${x}, ${z}, squares ${off}`); }
  }
});
test('the fence round the whole farm is in the list too, as far as it stands, and open at the gate; not at the wheel, not away in LA', () => {
  const view = JS('farm2view.js'), a = view.indexOf('const farm2FenceBoxes'), frame = view.slice(a, view.indexOf("if (typeof keloEveryFrame", a));
  for (const site of [0, 1]) {
    const { ctx } = farm([]);
    runInCtx(ctx, `globalThis.THREE = null; worldObstacles = [{ x: 1, z: 1, r: 2 }]; var obstacleVersion = 0, away = false, farm2V = { fences: null }; laIsAway = () => away; farmInstancedBounds = () => {}; farmGlbLoad = () => null; state.riding = null;
      state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.land.fenced = 0.5;`);
    ctx.THREE = THREE; runInCtx(ctx, 'farmGroup = new THREE.Group();\n' + frame);
    const near = (x, z) => runInCtx(ctx, `Math.min(...worldObstacles.filter(o => o.farmFence).map(o => obstacleProbe(o, ${x}, ${z}).d))`), go = js => { runInCtx(ctx, js); runInCtx(ctx, 'farm2FenceSolidFrame()'); };
    const S = JSON.parse(runInCtx(ctx, 'JSON.stringify(state.farm.site)')), mid = (S.minX + S.maxX) / 2;
    go('farmBuildFence()'); assert.ok(near(S.minX, S.minZ + 30) < 0, 'what stands'); assert.ok(near(S.minX + 40, S.maxZ) > 5, 'and nothing where there is none yet');
    go('state.farm.land.fenced = 1; farmBuildFence()'); for (const [x, z] of [[S.minX, S.minZ + 30], [S.maxX, S.minZ + 30], [mid, S.minZ], [mid, S.maxZ]]) assert.ok(near(x, z) < 0, `${x}, ${z}`);
    const g = JSON.parse(runInCtx(ctx, 'JSON.stringify(farmGatePoint())')); go('farmGateRt.k = 1'); assert.ok(near(g.x, g.z) > 1.5, 'through the open gate'); go('farmGateRt.k = 0'); assert.ok(near(g.x, g.z) < 0, 'not through the shut one'); assert.ok(near(g.x + 3.5, g.z) > 2 && near(g.x - 3.5, g.z) > 2, 'he can stand on both sides of it');
    const n = runInCtx(ctx, 'worldObstacles.length'), v = runInCtx(ctx, 'obstacleVersion'); go(''); assert.equal(runInCtx(ctx, 'obstacleVersion'), v, 'once'); assert.ok(n >= 5);
    go("state.riding = 'x'"); assert.equal(runInCtx(ctx, 'worldObstacles.length'), 1); go('state.riding = null'); assert.equal(runInCtx(ctx, 'worldObstacles.length'), n); go('away = true'); assert.equal(runInCtx(ctx, 'worldObstacles.length'), 1);
  }
});
