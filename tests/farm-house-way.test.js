'use strict';
// His way through the farmhouse's rooms (js/farmhouse.js farmHouseWay): from every place to every other, round every wall and thing of the models, on both sites
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const scene = fs.readFileSync(path.join(__dirname, '../js/scene.js'), 'utf8'), cut = (a, b) => scene.slice(scene.indexOf(a), scene.indexOf(b, scene.indexOf(a)));
const solids = ['farmhouse.glb', 'farmhouse_in.glb'].flatMap(f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))).scenes[0].extras.solids; });
const PLACES = { porch: [0, 6.3], sink: [0.7, 3.8], bench: [-0.7, 3.4], kitchen: [-5.2, 2.2], range: [-5.2, 0.1], shower: [-5.86, -3.74], pantry: [-2.5, 3], stove: [4.25, 1.1], bed: [2.65, -3.5], desk: [-1.5, -3.6], yard: [0, 10] };
const make = site => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farminside.js', 'js/farmhouse.js', 'js/farmhouselife.js'], { THREE: require('three'), findPath: (a, b) => [{ x: b.x, z: b.z }], worldObstacles: [], KELO_RADIUS: 0.55, currentPathPartial: false, GLOVE_PLACES: {}, WORK_GLOVE_STAND: 0.62 });
  runInCtx(ctx, cut('const obstacleProbeOut', '// Is (x, z) at least `pad` clear').replace('const obstacleProbeOut', 'var obstacleProbeOut') + cut('function obstacleHoldsTarget', '\n// Where he really') + cut('function pointBlocked', '\n// Same answer') + cut('function segmentTouches', '\n// On foot') + cut('const pathArea', '\n// (yes: only').replace('const pathArea', 'var pathArea')
    + 'globalThis.segmentInLake = () => false; globalThis.obstacleSignature = () => String(worldObstacles.length);' + cut('function segmentClear', '\n// Which grid cells'));
  runInCtx(ctx, `globalThis.getAnalyticalGroundHeight = () => 0; state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.riding = null; globalThis.farmHouseOpen = () => true;
    worldObstacles = ${JSON.stringify(solids)}.map(([x, z, hw, hd]) => ({ ...farmInAt('farmhouse', x, z), hw: hw * FARM_U, hd: hd * FARM_U, farm: true, house: true }));`);
  return ctx;
};
for (const site of [0, 1]) test('from every place to every other, through no wall, ' + (site ? 'second' : 'first') + ' site', () => {
  const bad = JSON.parse(runInCtx(make(site), `(() => { const P = ${JSON.stringify(PLACES)}, out = []; for (const a in P) for (const b in P) { if (a === b) continue; const s = farmInAt('farmhouse', ...P[a]), e = farmInAt('farmhouse', ...P[b]), w = farmPathInside(s, e); let q = s, len = 0;
    for (const n of w) { if (!segmentClear(q.x, q.z, n.x, n.z, e)) out.push(a + ' to ' + b + ' through something'); len += Math.hypot(n.x - q.x, n.z - q.z); q = n; } if (Math.hypot(q.x - e.x, q.z - e.z) > 0.05 || currentPathPartial) out.push(a + ' to ' + b + ' ends short'); if (len > 45) out.push(a + ' to ' + b + ' ' + len.toFixed(0) + ' u'); } return JSON.stringify(out); })()`));
  assert.deepEqual(bad, []);
});
test('where there is no way he is told so, and stays on this side of the wall', () => {
  const r = JSON.parse(runInCtx(make(0), `(() => { const box = farmInAt('farmhouse', 2.3, -0.65); worldObstacles.push({ x: box.x, z: box.z, hw: 1, hd: 0.3, farm: true }); const w = farmHouseWay(farmInAt('farmhouse', 4.2, 1.1), farmInAt('farmhouse', 2.65, -3.5)), e = w[w.length - 1]; return JSON.stringify([currentPathPartial, farmInLocal('farmhouse', e, {}).x]); })()`));
  assert.equal(r[0], true); assert.ok(r[1] < 0.95, 'in the bedroom: ' + r.join());
});
test('every place he stands for what he does there is free, and he gets there from the porch', () => {
  const r = JSON.parse(runInCtx(make(0), `(() => { const out = {}; for (const k in FARM_LIFE) { const b = FARM_LIFE[k].by; if (!b) continue; const to = farmInAt('farmhouse', b[0], b[1]), w = farmHouseWay(farmInAt('farmhouse', 0, 6.3), to), e = w[w.length - 1]; if (currentPathPartial || pointBlocked(to.x, to.z, to)) { const l = farmInLocal('farmhouse', e, {}); out[k] = l.x.toFixed(2) + ',' + l.z.toFixed(2); } } return JSON.stringify(out); })()`));
  assert.deepEqual(r, {});
});
