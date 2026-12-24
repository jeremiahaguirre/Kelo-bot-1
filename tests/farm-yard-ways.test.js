'use strict';

// The farmyard after 2026-12-24: one row of tools behind the machine shed, the combine's place on gravel, the way to the north field beside the pasture
// (seeding it never ended: he lined up from inside the fence), planned ways without wiggles, and a cab door that opens (BUG-504)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx } = require('./harness');

const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/manoeuvre.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'];
const make = site => { const ctx = createGameContext(FILES, { parkingSlotsFor: () => [], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false, keloNextFrame: async () => {} }); runInCtx(ctx, `state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === '${site}'), y: 0 }; Object.assign(state.farm.land, { graded: 1, lane: 1 });`); return ctx; };
const ask = (ctx, s) => JSON.parse(runInCtx(ctx, `JSON.stringify(${s})`));

for (const site of ['east', 'west']) describe('the yard, ' + site, () => {
  const ctx = make(site);
  it('every tool and every machine\'s bay on the yard\'s gravel, none on the grass', () => {
    const off = ask(ctx, `Object.keys(FARM_IMPLEMENTS).filter(k => !/mill/.test(k)).map(k => [k, farmLocalOf(farmImplParkSpot(k).x, farmImplParkSpot(k).z)]).concat(Object.keys(FARM_BAYS).map(k => [k, farmLocalOf(farmBay(k)[0], farmBay(k)[1])])).filter(([, l]) => !farmOnYard(l)).map(q => q[0])`);
    assert.deepEqual(off, []);
  });
  it('the hens\' run and the pasture stay grass', () => assert.deepEqual(ask(ctx, `[[50, 104], [44, 106], [60, 115]].map(([xm, dm]) => farmOnYard({ xm, dm }))`), [false, false, false]));
  it('the tools behind the shed are one row, and the corner behind the barn is free for the hay wagon', () => {
    const L = ask(ctx, `['planter', 'cultivator', 'digger', 'tiller', 'airblast', 'baler', 'mixer'].map(k => farmLocalOf(farmImplParkSpot(k).x, farmImplParkSpot(k).z))`);
    for (let i = 1; i < L.length; i++) assert.ok(L[i].xm - L[i - 1].xm > 3, 'side by side, in this order: ' + i);
    assert.ok(L.every(l => l.xm < 39 && l.dm > 75 && l.dm < 78));
  });
  it('a strip is never lined up for from inside the fenced pasture', () => {
    const r = ask(ctx, `(() => { state.farm.mixed = { pasture: { fenced: 1 } }; const f = p => farmFenced(farmWorld(...p)); return [f([68, 150]), f([76, 150]), f([60, 90])]; })()`);
    assert.deepEqual(r, [true, false, false]);
  });
  it('the field road beside the pasture is part of the planned way, the field is not', () => assert.deepEqual(ask(ctx, `[[76, 130], [82, 130], [76, 90], [50, 130]].map(q => farmOnFieldRoad(farmWorld(...q)))`), [true, false, false, false]));
});
describe('a planned way', () => {
  it('short arcs left and right down a straight road become one straight, no longer, from the same start to the same end', async () => {
    const ctx = make('east');
    const r = JSON.parse(await runInCtx(ctx, `(async () => { let p = { x: 0, z: 0, h: 0 }; const T = [{ ...p, rev: false }]; for (let i = 0; i < 24; i++) { const m = farmShuntMove(p, 1, i % 4 === 0 || i % 4 === 3 ? 1 : -1, 5, 1.4); T.push(...m); p = m[m.length - 1]; } const out = await farmRouteStraight(T, 5, () => true), len = t => t.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - t[i].x, q.z - t[i].z), 0), turn = t => t.slice(1).reduce((s, q, i) => s + Math.abs(manWrap(q.h - t[i].h)), 0); return JSON.stringify({ a: [len(T), turn(T)], b: [len(out), turn(out)], end: Math.hypot(out[out.length - 1].x - p.x, out[out.length - 1].z - p.z) }); })()`));
    assert.ok(r.end < 0.06, 'the same end: ' + r.end); assert.ok(r.b[0] <= r.a[0] * 1.01, 'no longer'); assert.ok(r.b[1] < r.a[1] / 4, `turning ${r.a[1].toFixed(1)} > ${r.b[1].toFixed(1)}`);
  });
  it('a tight bend slower than a wide one', () => {
    const v = ask(make('east'), `(() => { state.ridingSpeed = 1; const run = R => { let p = { x: 0, z: 0, h: 0 }; const m = farmShuntMove(p, 1, 1, R, 30); return farmRoutePace([{ ...p, rev: false }, ...m], 2)[30]; }; return [run(4), run(9), run(60)]; })()`);
    assert.ok(v[0] < v[1] && v[1] < v[2] && v[0] < 3.1, v.join());
  });
});
describe('the hay wagon', () => it('the bales on it no longer lie on the field, round ones and small squares', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farm2view.js'), 'utf8').split('\n').find(l => l.startsWith('function farm2BalesLying')), f = new Function(src + '; return farm2BalesLying;')();
  assert.deepEqual([f({ fieldBales: { round: 12, square: 5 }, wagonBales: 8 }), f({ fieldBales: { round: 0, square: 40 }, wagonBales: 40 }), f({ fieldBales: { round: 3, square: 0 } }), f({})].map(q => [q.round, q.square]), [[4, 5], [0, 0], [3, 0], [0, 0]]);
}));
describe('the hay on the field', () => it('cut hay is something he drives over, the bales are not', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farm2view.js'), 'utf8'), at = src.indexOf("'farm2Swath'");
  assert.match(src.slice(at, at + 260), /im\.userData\.solidPass = /); assert.doesNotMatch(src, /[rs]im\.userData\.solidPass/);
}));
describe('the big tractor\'s cab door (BUG-504)', () => {
  const buf = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles/tractor4wd.glb')), json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  it('is a part of its own, hinged where the drawn model has it', () => {
    const n = json.nodes.find(q => q.name === 'door'), D = ask(make('east'), 'TRACTOR4WD_DIM.door'); assert.ok(n && n.children && n.children.length, 'the door with its frame and glass');
    assert.ok(Math.abs(n.translation[0] - D[0]) < 0.005 && Math.abs(n.translation[2] - D[1]) < 0.005, JSON.stringify(n.translation));
  });
  it('open, it stands clear of his shoulders on the steps and of the rail behind it', () => {
    const open = Number(/doorOpen: ([\d.]+), farm: 'bigtractor'/.exec(fs.readFileSync(path.join(__dirname, '../js/farmmodels.js'), 'utf8'))[1]), D = ask(make('east'), 'TRACTOR4WD_DIM.door'), x = json.nodes.find(q => q.name === 'mark_step_5').translation[0];
    // (0.565 m wide; his shoulders 0.21 m to a side and 0.07 round; the rail upright at -0.97, -1.10, 0.018 round)
    const at = r => [D[0] + r * Math.cos(open), D[1] - r * Math.sin(open)]; let rail = 9; for (let r = 0; r <= 0.565; r += 0.005) { const p = at(r); assert.ok(p[0] < x - 0.28, 'at ' + r.toFixed(2) + ': ' + p[0].toFixed(3)); rail = Math.min(rail, Math.hypot(p[0] + 0.97, p[1] + 1.10)); }
    assert.ok(rail > 0.035, 'the rail ' + rail.toFixed(3));
  });
  it('the steps lean in to it: each further in than the one below', () => {
    const z = [1, 2, 3, 4, 5].map(i => json.nodes.find(q => q.name === 'mark_step_' + i).translation[2]); for (let i = 1; i < 5; i++) assert.ok(z[i] > z[i - 1] + 0.1, z.join());
  });
});
