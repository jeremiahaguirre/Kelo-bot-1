'use strict';
// js/vehiclesolid.js for the planners (BUG-233): the route grid, the planned poses and the last check ask the same drawn squares, and he
// slows down in time for what stands on his way.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');

function world() {
  const ctx = vm.createContext({ Math, Map, Set, console, performance: { now: () => 0 }, window: {}, solid: { pass: 2 }, rayFastBuild() {}, state: { vehicles: [{ id: 'a', kind: 'truck' }], riding: 'a', botPos: { x: 0, z: 0 }, botRotY: 0 }, vehicleMeshes: { a: {} },
    PATH_CELL: 0.75, PATH_MIN_X: -30, PATH_MIN_Z: -30, PATH_COLS: 80, PATH_ROWS: 80, manState: { traj: null }, drvState: {}, currentPath: [], keloMotion: { speed: 0 }, others: [], me: { len: 8, half: 1.6, cx: 0, turnR: 6 } });
  vm.runInContext(`function drvCell(x, z) { const c = Math.floor((x - PATH_MIN_X) / PATH_CELL), r = Math.floor((z - PATH_MIN_Z) / PATH_CELL); return c < 0 || r < 0 || c >= PATH_COLS || r >= PATH_ROWS ? -1 : r * PATH_COLS + c; }
    function drvRiding() { return me; } function drvOtherVehicles() { return others; }`, ctx);
  vm.runInContext(src('vehiclesolid.js') + `
    // a post, r half its width, drawn into the squares in the bands \`bits\`
    function post(x, z, r = 0.12, bits = 255) { for (let u = Math.floor((x - r) / VS_CELL); u <= Math.floor((x + r) / VS_CELL); u++) for (let v = Math.floor((z - r) / VS_CELL); v <= Math.floor((z + r) / VS_CELL); v++) {
      const i = Math.floor(u / VS_N), j = Math.floor(v / VS_N), k = vsKey(i, j); let T = vsMap.tiles.get(k); if (!T) vsMap.tiles.set(k, T = { i, j, sign: 0, cells: new Uint8Array(VS_N * VS_N) });
      T.cells[(v - j * VS_N) * VS_N + u - i * VS_N] |= bits; T.sign++; vsMap.ver++; for (const b in vsNearG) vsNearG[b].todo.add(k); } }`, ctx);
  ctx.run = js => vm.runInContext(js, ctx);
  return ctx;
}

describe('the planners ask the same squares as the last check', () => {
  it('the distance of every cell to the next drawn square is right to the centimetre', () => {
    const w = world(); w.run('var P = [[3.1, 2.2], [-7.4, 11.9], [8.01, -8.01]]; P.forEach(p => post(...p))');
    const worst = w.run(`(() => { const D = vsNearGrid(3), S = []; let e = 0; for (const T of vsMap.tiles.values()) T.cells.forEach((c, k) => { if (c) S.push([T.i * VS_TILE + (k % VS_N + 0.5) * VS_CELL, T.j * VS_TILE + (Math.floor(k / VS_N) + 0.5) * VS_CELL]); });
      for (let k = 0; k < D.length; k++) { const x = PATH_MIN_X + (k % PATH_COLS + 0.5) * PATH_CELL, z = PATH_MIN_Z + (Math.floor(k / PATH_COLS) + 0.5) * PATH_CELL; e = Math.max(e, Math.abs(D[k] - Math.min(VS_FAR, ...S.map(q => Math.hypot(q[0] - x, q[1] - z))))); } return e; })()`);
    assert.ok(worst < 0.01, `off by ${worst}`);
  });
  it('what was built after a square was looked at is on the map once the land is looked at again', async () => {
    const w = world(); w.keloNextFrame = async () => {};
    w.run(`vsMap.tiles.set(vsKey(2, 2), { i: 2, j: 2, sign: 0, cells: null }); vsTileJob = (i, j) => i === 2 && j === 2 ? { i, j, sign: 5, steps: (function* () { yield; const c = new Uint8Array(VS_N * VS_N); c[0] = 1; return c; })() } : null;`);
    await w.run('vsLandAgain(0, 0, 40, 40)');
    assert.equal(w.run('vsMap.tiles.get(vsKey(2, 2)).cells[0]'), 1); assert.equal(w.run('vsMap.tiles.get(vsKey(2, 2)).sign'), 5);
  });
  it('one thing taken away, the cells round it are free again', () => {
    const w = world(); w.run('post(3.1, 2.2); post(5.6, 2.2); vsNearGrid(3)');
    w.run('vsMap.tiles.clear(); vsMap.ver++; post(5.6, 2.2); vsMap.tiles.get(vsKey(0, 0)).sign = 99');
    assert.ok(w.run('vsNearGrid(3)[drvCell(3.1, 2.2)]') > 2, 'the first post is gone'); assert.ok(w.run('vsNearGrid(3)[drvCell(5.6, 2.2)]') < 0.6);
  });
  it('built a few tiles at a time it is the same as all at once', () => {
    const js = 'for (let i = 0; i < 40; i++) post(Math.sin(i) * 25, Math.cos(i * 2.3) * 25);', a = world(), b = world(); a.run(js); b.run(js);
    for (let i = 0; i < 60; i++) b.run('vsNearGrid(3, 1)');
    assert.equal(a.run('vsNearGrid(3).join()'), b.run('vsNearGrid(3).join()')); assert.equal(b.run('vsNearGrid(3, 0) && vsNearG[vsBitsFor(3)].todo.size'), 0);
  });
  it('a pose the quick look calls clear has no square in the body, at 4,000 poses', () => {
    const w = world(); w.run('post(3.1, 2.2); post(-4, 6); post(0.5, -7); post(-6.3, -3.2, 0.4)');
    const bad = w.run(`(() => { let bad = 0, hit = 0, s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, S = []; for (const T of vsMap.tiles.values()) T.cells.forEach((c, k) => { if (c) S.push([T.i * VS_TILE + (k % VS_N + 0.5) * VS_CELL, T.j * VS_TILE + (Math.floor(k / VS_N) + 0.5) * VS_CELL]); });
      for (let i = 0; i < 4000; i++) { const x = rnd() * 24 - 12, z = rnd() * 24 - 12, h = rnd() * 6.283, fx = Math.sin(h), fz = Math.cos(h), n = vsPoseHits(null, x, z, h, me), E = VS_EDGE + 0.05;
        const m = S.filter(q => { const dx = q[0] - x, dz = q[1] - z; return Math.abs(dx * fx + dz * fz) < me.len / 2 + E && Math.abs(dx * fz - dz * fx) < me.half + E; }).length; if (m) hit++; if (m !== n) bad++; } return [bad, hit]; })()`);
    assert.equal(bad[0], 0); assert.ok(bad[1] > 300, `${bad[1]} of them hit`);
  });
  it('one passes under a beam that is higher than it is', () => {
    const w = world(); w.run('post(3, 3, 0.4, 1 << 5)');
    assert.ok(w.run('vsNearGrid(3)[drvCell(3, 3)]') > 4); assert.ok(w.run('vsNearGrid(5.5)[drvCell(3, 3)]') < 0.6);
  });
});

// (BUG-527: the mixer's mirrors, 1.67 u up, over a 1 m railing: a centimetre lower than its plan had it, each step was refused there and the trip was lost)
describe('a box over a low thing', () => {
  // a rail whose top is `top` high, along x at z 3, in the lowest band (0.45 to 1.5); a box from y0 up over it; its vehicle stands at `y`
  const deep = (top, y0, y) => {
    const w = world(); w.getIslandGroundHeight = () => 0;
    const s = src('solid.js'), i = s.indexOf('const _solidNear ='); w.run(s.slice(i, s.indexOf('\n    }', i) + 6));
    w.run(`for (let x = -3; x < 3; x += 0.25) post(x, 3.1, 0.05, 1);
      vsRecsOver = () => [{ b: [-3, 0, 3, 3, ${top}, 3.2] }]; vsStill = () => true; vsDoorway = () => false;
      solidTriangles = (r, x0, ya, z0, x1, yb, z1, f) => { if (ya <= ${top}) { f([-3, ${top}, 3, 3, ${top}, 3, 3, ${top}, 3.2]); f([-3, ${top}, 3, 3, ${top}, 3.2, -3, ${top}, 3.2]); } };`);
    return w.run(`vsInDrawn(vsPlace([{ x: 0, z: 3.1, ux: 1, uz: 0, hl: 0.3, hw: 2.4, y0: ${y0}, y1: 3 }], 0, ${y}, 0, 0)).max`);
  };
  it('passes over it, standing as high as the plan has it or 5 cm lower', () => { assert.equal(deep(1, 1.5, 0), 0); assert.equal(deep(1, 1.5, -0.05), 0); });
  it('is held where it really meets it', () => { assert.ok(deep(1.48, 1.5, -0.05) > 0.1); assert.ok(deep(1, 0.8, 0) > 0.1); });
});

describe('he slows down in time', () => {
  const cap = (z, v, more = '') => { const w = world(); w.run(`vsMeshOf = () => null; vsPlanBoxes = () => null; vsRidden = () => state.vehicles[0]; currentPath = [{ x: 0, z: 40 }]; keloMotion.speed = ${v}; ${z === null ? '' : `post(0, ${z}); post(-20, -20);`} ${more}`); return w.run(`vsAheadCap(${v})`); };
  it('nothing in the way: as fast as he likes', () => assert.equal(cap(null, 8, 'post(20, 20)'), Infinity));
  it('a post ahead: a speed he can stop from before he is there', () => {
    let last = 0;
    for (const z of [6, 8, 10, 12]) { const c = cap(z, 9), room = z - 4 - 0.12; assert.ok(c >= last, `${z}: ${c}`); assert.ok(c <= Math.max(0.9, Math.sqrt(2 * 3.5 * room)) + 1e-6, `${z}: ${c} with ${room} u to go`); last = c; }
    assert.ok(cap(6, 9) < 3); assert.equal(cap(4.6, 9), 0.9, 'the last bit he creeps');
  });
  it('another vehicle ahead counts as well, one beside the way does not', () => {
    assert.ok(cap(null, 9, 'post(20, 20); others = [{ x: 0, z: 12, a: 0, hl: 3, hw: 1.5 }]') < 7);
    assert.equal(cap(null, 9, 'post(20, 20); others = [{ x: 6, z: 12, a: 0, hl: 3, hw: 1.5 }]'), Infinity);
  });
});

// a piece of a file: from its first line that begins with `a` to the end of the function `b`
const part = (f, ...names) => { const L = src(f).split('\n'); return names.map(n => { const i = L.findIndex(l => l.startsWith(n)); assert.ok(i >= 0, n); if (/^(const|let)/.test(n)) return L[i]; const j = L.findIndex((l, k) => k > i && l === '    }'); return L.slice(i, j + 1).join('\n'); }).join('\n'); };

describe('a crawler close to its place, past the edge of the route grid', () => {
  // walls: [x0, z0, x1, z1]; the body 11 long, its middle 3 ahead of where it turns, 4 wide
  const plan = (from, to, h, walls) => {
    const ctx = vm.createContext({ Math, walls, me: { tracked: true } });
    vm.runInContext(`const RIG_FINE = {}; function manWrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); } function drvOtherVehicles() { return []; } function rigGround() { return null; }
      function rigClear() { return q => { const fx = Math.sin(q.h), fz = Math.cos(q.h); for (let a = -2.5; a <= 8.5; a += 0.5) for (let b = -2; b <= 2; b += 0.5) { const x = q.x + fx * a + fz * b, z = q.z + fz * a - fx * b; if (walls.some(w => x > w[0] && x < w[2] && z > w[1] && z < w[3])) return false; } return true; }; }
      ${part('manoeuvre.js', 'const MAN_SPIN_OUT', 'const MAN_CRAWL_FAR', 'function manSpinClear', 'function manCrawl')}`, ctx);
    Object.assign(ctx, { from, to, h }); return { P: vm.runInContext('manCrawl(from, to, h, me)', ctx), clear: vm.runInContext('rigClear()', ctx) };
  };
  // each step of the plan driven in pieces: nothing touched, and it ends on its place facing the way it should
  const drive = (from, P, clear) => { let q = { ...from }; for (const s of P) { const a = { ...q }, n = 40, turn = s.spin === undefined ? 0 : Math.atan2(Math.sin(s.spin - a.h), Math.cos(s.spin - a.h)); for (let i = 1; i <= n; i++) { q = s.spin === undefined ? { x: a.x + (s.x - a.x) * i / n, z: a.z + (s.z - a.z) * i / n, h: a.h } : { ...a, h: a.h + turn * i / n }; assert.ok(clear(q), `touches at ${JSON.stringify(q)}`); } } return q; };
  it('in the open: a turn, straight over, a turn', () => {
    const from = { x: 0, z: 0, h: 0 }, { P, clear } = plan(from, { x: -12, z: 0 }, 0, []); assert.equal(P.length, 3); const e = drive(from, P, clear);
    assert.ok(Math.hypot(e.x + 12, e.z) < 0.01 && Math.abs(Math.sin(e.h)) < 0.01);
  });
  it('a post at its tail and a wall by its place: out first, and in straight', () => {
    const from = { x: 0, z: 0, h: 0 }, { P, clear } = plan(from, { x: -12, z: 0 }, 0, [[0.7, -3.4, 1.7, -2.6], [-21, -9, -16, -2.4]]); assert.ok(P, 'a way'); assert.ok(P[0].spin === undefined, 'it moves before it turns');
    const e = drive(from, P, clear); assert.ok(Math.hypot(e.x + 12, e.z) < 0.01 && Math.abs(Math.sin(e.h)) < 0.01);
  });
  it('shut in: no plan', () => { assert.equal(plan({ x: 0, z: 0, h: 0 }, { x: -12, z: 0 }, 0, [[-6, -40, -5, 40]]).P, null); });
});

describe('the plant\'s barrier', () => {
  it('goes up for a vehicle that comes driving, not for one parked further off, and down behind it', () => {
    let now = 0; const ctx = vm.createContext({ Math, keloClock: () => () => now, state: { riding: 'a', vehicles: [{ id: 'a', x: 0, z: 40 }] }, vehicleMeshes: {} });
    vm.runInContext(`${src('plantsite.js').split('\n').filter(l => /^(const|let|var) .*(PLANT_BARRIER_|plantBarrier\b)/.test(l)).join('\n')}\n${part('plantsite.js', 'function plantBarrierFrame')}\nplantBarrier.arm = { position: { x: 0, z: 0 }, rotation: { x: 0 } };`, ctx);
    const run = s => { for (let i = 0; i < s * 30; i++) { now += 1000 / 30; vm.runInContext('plantBarrierFrame()', ctx); } return vm.runInContext('[plantBarrier.up, plantBarrier.arm.rotation.x]', ctx); };
    assert.equal(run(5)[0], 0, 'shut'); ctx.state.vehicles[0].z = 8; assert.ok(run(0.3)[0] < 1, 'not in one frame'); const up = run(6); assert.equal(up[0], 1); assert.ok(Math.abs(up[1]) > 1.2, 'up');
    ctx.state.vehicles[0].z = 40; assert.equal(run(6)[0], 0, 'down again'); ctx.state.riding = null; ctx.state.vehicles[0].z = 8.5; assert.equal(run(5)[0], 0, 'one parked 12.5 u off does not open it');
  });
});

describe('a plan never begins with a move the last check refuses', () => {
  it('near its start: deeper in what is drawn than it stands is no, sliding off is yes', () => {
    const w = world(); w.run('post(1.72, 3)');   // (its flank is at 1.6: beside it, not in it by the check, in it by the planners\' margin)
    w.run('vsMeshOf = () => ({ isObject3D: true, position: { y: 0 } }); vsBoxes = () => ({ out: [{ x: 0, z: 0, ux: 1, uz: 0, hl: 4, hw: 1.5, y0: 0.3, y1: 2 }] }); getIslandGroundHeight = () => 0; vsTile = (i, j) => { const T = vsMap.tiles.get(vsKey(i, j)); return T ? T.cells : null; };');
    const r = JSON.parse(w.run('JSON.stringify((() => { const d = vsDeeper({ id: "a" }, { x: 0, z: 0, h: 0 }); return [d(0, 0, 0), d(0.3, 0, 0), d(-0.3, 0, 0), d(0, -0.5, 0), d(0, 0, 0.1)]; })())'));
    assert.deepEqual(r, [false, true, false, false, true]);
  });
});
