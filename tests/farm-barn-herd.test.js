// The barn's ways and stock (js/farminside.js): the herd goes in one after another at its south doors on both sites, waits
// for the one before her, takes turns over the door bay, and the bales are as many as he has
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadReal } = require('./north-real');
const start = `state.farm = farmDefaultState(); const F = farmState(), X = farm2State();
  const at = id => { const c = FARM_SITE_CANDIDATES.find(q => q.id === id); F.site = { ...c, y: 1 }; };
  const cow = (id, x, z, h, path, more = {}) => { const p = farmInAt('barn', x, z); return { id, kind: 'dairy', x: p.x, z: p.z, h, path: path.map(q => farmInAt('barn', ...q)), pi: 0, area: 'barn', sc: 1, dead: false, boarded: false, feeding: false, stall: null, ...more }; };
  const N = Math.PI / 2, S = -Math.PI / 2;   // (nose to -z, to +z: x goes with cos h, z with -sin h)
  let big = []; const hold = () => { farm2V.big = big; return big.map(s => farmBarnHold(s)); };`;
const go = src => { const { run } = loadReal(); return JSON.parse(run(`JSON.stringify((() => { ${start} ${src} })())`)); };

for (const id of ['east', 'west']) describe('the barn on the ' + id + ' site', () => {
  it('her way in from the pen is through the south doors, straight on to the bay before the stalls', () => {
    const r = go(`at('${id}'); const way = farm2RouteBetween('pen', 'barn').map(p => farmInLocal('barn', p, { x: 0, z: 0 })); return { last: way[way.length - 1], before: way[way.length - 2], turned: farmTurned('barn') };`);
    assert.equal(r.turned, false); assert.ok(Math.abs(r.last.x) < 0.1 && r.last.z > 12.5 && r.last.z < 15, JSON.stringify(r.last)); assert.ok(r.before.z > r.last.z);
  });
  it('one behind another waits, the one in front goes on; a cow across the barn does not hold her', () => {
    const r = go(`at('${id}'); big = [cow('a1', 4.45, 6, N, [[4.45, 4.4]]), cow('a2', 4.45, 8.2, N, [[4.45, 5]])]; const near = hold(); big = [cow('a1', 4.45, 5, N, [[4.45, 4.4]]), cow('a2', 4.45, 10.5, N, [[4.45, 5]])]; const far = hold(); big = [cow('a1', 4.45, 6, N, [[4.45, 4.4]]), cow('a2', -4.45, 8.2, N, [[-4.45, 5]])]; return { near, far, across: hold() };`);
    assert.deepEqual(r, { near: [false, true], far: [false, false], across: [false, false] });
  });
  it('two that meet nose to nose: only one of them waits; one lying in her stall holds nobody', () => {
    const r = go(`at('${id}'); big = [cow('a1', 4.45, 6, N, [[4.45, 4.4]]), cow('a2', 4.45, 3.2, S, [[4.45, 9]])]; const meet = hold(); big = [cow('a1', 4.45, 6, N, [[4.45, 4.4]]), cow('a2', 4.45, 4, N, [])]; return { meet, still: hold() };`);
    assert.deepEqual(r, { meet: [false, true], still: [false, false] });
  });
});
it('sent on while under way: out by the doors she came in at, never straight through the wall', () => {
  const r = go(`at('east'); const s = cow('a1', 4.45, 9, N, [[4.45, 6], [7.2, 6]], { stall: { side: 1, z: 6, n: 1 } }); farm2V.big = [s];
    const show = w => w.map(p => { const q = farmInLocal('barn', p, { x: 0, z: 0 }); return [+q.x.toFixed(2), +q.z.toFixed(2)]; });
    return { pen: show(farmBarnWay(s, 'pen')), stall: s.stall };`);
  assert.equal(r.stall, null);
  const out = r.pen.findIndex(p => Math.abs(p[0]) > 9 || Math.abs(p[1]) > 15), door = r.pen[out - 1];
  assert.ok(out > 0 && Math.abs(door[0]) < 0.6 && door[1] > 12, JSON.stringify(r.pen));
});
it('as many bales as he has, each on the floor or on others, none in another, none past the loft', () => {
  const r = go(`X.hay.square = 73; farmStock = k => k === 'bedding' ? 10 : 0; const n = farmBaleStock(); return { n, hay: farmBaleSpots('hay', n.hay), straw: farmBaleSpots('straw', n.straw), full: farmBaleSpots('hay', 5000).length, L: FARM_BALES };`);
  assert.deepEqual(r.n, { hay: 73, straw: 67 }); assert.equal(r.hay.length, 73); assert.equal(r.straw.length, 67); assert.equal(r.full, 600);   // (four high, as far as he reaches)
  for (const k of ['hay', 'straw']) for (const [x, y, z] of r[k]) {
    const floor = r.L[k].some(s => Math.abs(s.y - y) < 1e-6 && x > s.x && x < s.x + s.nx * 0.91 && z > s.z && z < s.z + s.nz * 0.47);
    assert.ok(floor || r[k].some(b => Math.abs(b[0] - x) < 1e-6 && Math.abs(b[2] - z) < 1e-6 && Math.abs(y - b[1] - 0.355) < 1e-6), k + ' ' + [x, y, z]);
    assert.equal(r[k].filter(b => Math.abs(b[0] - x) < 0.9 && Math.abs(b[2] - z) < 0.46 && Math.abs(b[1] - y) < 0.35).length, 1);
    assert.ok(Math.abs(x) + 0.45 < 8.8 && z - 0.23 > -14.75);
  }
});
it('turned back halfway to the pasture: home along the way she came, in at the south doors; and on again from there', () => {
  const r = go(`at('east'); const W = farm2RouteBetween('barn', 'pasture'), p = W[W.length - 5], q = W[W.length - 4], show = w => w.map(a => { const l = farmInLocal('barn', a, { x: 0, z: 0 }); return [+l.x.toFixed(2), +l.z.toFixed(2)]; });
    const s = { id: 'a1', kind: 'dairy', x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, h: 0, path: W.slice(-4), pi: 0, area: 'pasture', barnTrip: true, sc: 1 }; farm2V.big = [s];
    const back = farmBarnWay(s, 'barn'); s.area = 'barn'; s.barnTrip = true; s.path = back; return { back: show(back), way: show(W), again: show(farmBarnWay(s, 'pasture')) };`);
  assert.deepEqual(r.back, r.way.slice(0, -4).reverse()); assert.deepEqual(r.again, r.way.slice(-4));
  const last = r.back[r.back.length - 1]; assert.ok(Math.abs(last[0]) < 0.1 && last[1] > 12.5, JSON.stringify(last));
});
