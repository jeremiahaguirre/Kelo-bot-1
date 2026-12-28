// The surf south of LA's pier (js/lasurf.js): one account of the water, the same in the shader and in JS; where it is;
// waves that stand up, break from one end to the other and run out; a flat sea everywhere else
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const ctx = vm.createContext({ THREE: { ...THREE }, console, Math, performance: { now: () => 0 }, LA_ORIGIN: { x: 12000, z: 0 }, LA_LAYER: 5, LA_CURB: 0.12, LA_BUILDERS: [], window: {}, document: {} });
const run = code => vm.runInContext(code, ctx);
run(read('js/lamap.js')); run(read('js/lasurf.js')); run(read('js/lasurfmark.js'));
run('var laDay = 2.4; laSurfNow.day = laDay;');

// The shader's own words as JS: numbers and scalar functions only are used in it (LA_SURF_GLSL), so the two languages differ
// in their declarations alone
function shaderAsJs(glsl) {
  const body = glsl.replace(/\/\/.*$/gm, '').replace(/\b(?:float|void)\s+(k\w+)\s*\(([^)]*)\)\s*\{/g, (_, n, a) => `function ${n}(${a.replace(/\bfloat\s+/g, '')}) {`).replace(/\bfloat\s+/g, 'let ');
  const make = new Function(`const { sin, cos, exp, sqrt, max, min } = Math, clamp = (x, a, b) => min(max(x, a), b), mix = (a, b, k) => a + (b - a) * k;
    ${body}
    return { A: kSurfA, bend: kSurfBend, at(s, q, W) { kLight = 0; kH = 0; kFoam = 0; kWhite = 0; kTop = 0; kNear = 0; kBroke = -99; const A = kSurfA(s) * W.k, Tq = kSurfT(q); if (A > 0) for (const w of W.waves) kSurfWave(s, q, Tq, A, W.t, w.D, w.H, w.B0, w.kB, w.B1, w.seed, w.T); return { h: kH, foam: kFoam, white: kWhite, top: kTop, near: kNear, broke: kBroke }; } };`);
  return make();
}

describe('LA surf', () => {
  it('the shader and JS reckon the same water', () => {
    const G = shaderAsJs(run('LA_SURF_GLSL')), N = run('laSurfNow'), step = run('laSurfStep'), water = run('laSurfWater'), bend = run('laSurfBend');
    let worst = 0, stood = 0, n = 0, rnd = 7; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 60; k++) {
      step(1000 + r() * 400, 1);
      for (let i = 0; i < 400; i++) {
        const s = -30 + r() * 172, q = -12 + r() * 227, a = water(s, q, {}), b = G.at(s, q, N);
        for (const key of ['h', 'foam', 'white', 'top', 'near', 'broke']) worst = Math.max(worst, Math.abs(a[key] - b[key]));
        worst = Math.max(worst, Math.abs(bend(s, q) - G.bend(s, q))); if (a.h > 1) stood++; n++;
      }
    }
    assert.equal(n, 24000); assert.ok(stood > 200, `${stood} places on a wave`);
    assert.ok(worst < 1e-9, `the two differ by ${worst}`);
  });

  it('the shader and JS reckon the same groove, track, rings and splash, and what stands on the water has them under it', () => {
    const G = (() => { const body = (run('LA_SURF_GLSL') + run('LA_SURF_MARK_GLSL')).replace(/\/\/.*$/gm, '').replace(/\b(?:float|void)\s+(k\w+)\s*\(([^)]*)\)\s*\{/g, (_, n, a) => `function ${n}(${a.replace(/\bfloat\s+/g, '')}) {`).replace(/\bfloat\s+/g, 'let ');
      return new Function(`const { sin, cos, exp, sqrt, max, min } = Math, clamp = (x, a, b) => min(max(x, a), b), mix = (a, b, k) => a + (b - a) * k; ${body}
        return (s, q, M) => { kMarkClear(); for (let i = 1; i < M.n; i++) { const a = M.legs[i - 1], b = M.legs[i]; kMarkLeg(s, q, a.s, a.q, a.w, a.h, a.f, b.s, b.q, b.w, b.h, b.f); } kMarkTrack(); for (const r of M.rings) kMarkRing(s, q, r.s, r.q, r.age, r.amp); return { h: kMarkH, foam: kMarkF, ds: kMarkS, dq: kMarkQ }; };`)(); })();
    run('laSurfStep(1000, 1); laSurfMarkOn();'); const M = run('laSurfMark'), at = run('laSurfMarkAt'), step = run('laSurfMarkStep');
    let s = 20, d = 70, yaw = 0; for (let i = 0; i < 80; i++) { yaw += 0.05 * Math.sin(i / 9); const c = Math.cos(yaw), n = Math.sin(yaw); s += c * 0.3; d += n * 0.3; run('laSurfStep')(1000 + i / 30, 1); if (i === 50) run('laSurfRing')(s, d - 3, 0.55); step(1 / 30, { s, d, ds: c, dd: n, v: 9, up: true, turn: Math.sin(i / 9), press: 1 }); }
    let worst = 0, deep = 0, rim = 0, white = 0, slope = 0;
    for (let i = 0; i < 6000; i++) {
      const a = s - 24 + (i % 100) * 0.3, b = M.q - 6 + Math.floor(i / 100) * 0.2, x = at(a, b, {}), y = G(a, b, M), e = 1e-4;
      for (const k of ['h', 'foam', 'ds', 'dq']) worst = Math.max(worst, Math.abs(x[k] - y[k]));
      deep = Math.min(deep, x.h); rim = Math.max(rim, x.h); white = Math.max(white, x.foam);
      slope = Math.max(slope, Math.abs((at(a, b + e, {}).h - at(a, b - e, {}).h) / (2 * e) - x.dq) > 0.02 ? 1 + (slope | 0) : 0);
    }
    assert.ok(worst < 1e-9, `the two differ by ${worst}`); assert.ok(deep < -0.08 && rim > 0.01 && white > 0.4, `${deep} deep, ${rim} high, foam ${white}`);
    assert.ok(slope < 60, `${slope} of 6000 slopes are not those of the height`);   // (only where two stretches meet)
    const p = run('laSurfXZ')(s, d, {}), wet = run('laSurfAt')(p.x, p.z, {}).y; run('laSurfMarkOff()'); const dry = run('laSurfAt')(p.x, p.z, {}).y;
    assert.ok(wet < dry - 0.03, `laSurfAt has the groove in it: ${wet} and ${dry}`); assert.equal(at(s, M.q, {}).h, 0);
  });

  it('a wave rises, breaks at the peak first and then along its length to the north, and is gone at the sand', () => {
    const N = run('laSurfNow'), step = run('laSurfStep'), brk = run('laSurfBreak'), S = run('LA_SURF');
    step(1000, 1);
    const big = { ...N.waves.slice().sort((a, b) => b.H - a.H)[0] }, T0 = run('laSurfTime')(big.n), when = {}, high = {};
    for (let t = T0 - 26; t < T0 + 1; t += 0.05) {
      step(t, 1); const w = N.waves.find(v => v.n === big.n); if (!w) continue;
      for (const s of [0, 20, 40, 60, 80]) {
        const o = run('laSurfWater')(s, w.D, {}); high[s] = Math.max(high[s] || 0, o.h);
        if (when[s] === undefined && brk(s, w.B0, w.kB, w.B1, w.seed) > w.D) when[s] = t - T0;
      }
      if (t > T0 + 0.4) assert.ok(run('laSurfWater')(40, w.D, {}).h < 0.15, `${run('laSurfWater')(40, w.D, {}).h} high at the sand, ${(t - T0).toFixed(2)} s, D ${w.D}`);
    }
    const order = [0, 20, 40, 60, 80].map(s => when[s]);
    for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1] + 0.8, `breaks in turn: ${order.map(v => v.toFixed(1))}`);
    // (a ride: 80 units of coast in so many seconds, over the ground with the wave's own way in)
    const secs = order[4] - order[0]; assert.ok(secs > 7 && secs < 16, `the peel takes ${secs.toFixed(1)} s`);
    // shoulder to head high for him (2.7 u tall): the biggest waves of an average day
    assert.ok(high[40] > 1.9 && high[40] < 3.4, `${high[40].toFixed(2)} u high`);
    assert.ok(S.day[0] >= 1.3 && S.day[1] <= 2.9);
  });

  it('comes in sets, and the size goes by the day, wind and rain', () => {
    const day = run('laSurfDay'), [lo, hi] = run('LA_SURF').day, sizes = [];
    for (let d = 1; d < 60; d++) { const v = day({ day: d }, { strength: 0.3 }, 0); assert.ok(v >= lo && v <= hi); sizes.push(v); assert.ok(day({ day: d }, { strength: 0.9 }, 1) >= v); }
    assert.ok(Math.max(...sizes) - Math.min(...sizes) > 0.6, 'small days and big ones');
    const H = Array.from({ length: 22 }, (_, n) => run('laSurfHeight')(5000 + n)), top = Math.max(...H);
    assert.ok(H.filter(h => h > 0.8 * top).length >= 6 && H.filter(h => h < 0.55 * top).length >= 6, 'big ones and a calmer spell');
    // a wave on its way in keeps its height when the wind changes
    run('laSurfNow.day = 1.5'); assert.equal(run('laSurfHeight')(5000), H[0]); run('laSurfNow.day = laDay; laSurfNow.heights.clear()');
    for (let n = 100; n < 400; n++) { const gap = run('laSurfTime')(n + 1) - run('laSurfTime')(n); assert.ok(gap > 8 && gap < 11.2); }
  });

  it('while he is out on a board the calm between two sets is two small waves long, and no wave already seen changes', () => {
    run('laSurfNow.day = 2; laSurfNow.heights.clear(); laSurfNow.skip = 0; laSurfNow.keen = false'); const H = run('laSurfHeight'), before = [7000, 7001, 7002].map(n => H(n));
    run('laSurfNow.keen = true'); let calm = 0, most = 0, big = 0; for (let n = 7003; n < 7035; n++) { const h = H(n) / 2; if (h < 0.6) most = Math.max(most, ++calm); else { calm = 0; big++; } }
    run('laSurfNow.keen = false'); assert.ok(most <= 3 && big > 18, `${most} small ones on end, ${big} big ones of 32`); assert.deepEqual([7000, 7001, 7002].map(n => H(n)), before);
    run('laSurfNow.skip = 0; laSurfNow.heights.clear(); laSurfNow.day = laDay');
  });

  it('the foam of a track that comes round close to itself has no straight cut edge', () => {
    run('laSurfStep(1000, 1); laSurfMarkOn()'); const M = run('laSurfMark'), at = run('laSurfMarkAt');
    [[20, 70, 0], [16, 70, 0], [16, 72, 0.9], [20, 72, 0.9]].forEach(([s, q, f], i) => Object.assign(M.legs[i], { s, q, w: 0.9, h: 0.1, f })); M.n = 4; M.box = [0, 40, 50, 90];
    let jump = 0; for (let q = 69; q < 73; q += 0.01) jump = Math.max(jump, Math.abs(at(19, q + 0.01, {}).foam - at(19, q, {}).foam));
    run('laSurfMarkOff()'); assert.ok(jump < 0.03, `${jump} from one place to the next, 1 cm on`);
  });

  it('is one place: flat at the edges of its patch, at the pier, at the groin and out where the boats sail', () => {
    const step = run('laSurfStep'), at = run('laSurfAt'), XZ = run('laSurfXZ'), S = run('LA_SURF');
    for (let t = 1000; t < 1110; t += 3.7) {
      step(t, 1);
      for (let i = 0; i <= 60; i++) {
        const s = S.s0 + (S.s1 - S.s0) * i / 60, d = S.q0 + (S.q1 - S.q0) * i / 60;
        for (const [a, b] of [[S.s0, d], [S.s1, d], [s, S.q1]]) assert.ok(Math.abs(run('laSurfWater')(a, b, {}).h) < 1e-3, `${a},${b}`);
        for (const [a, b] of [[S.s1 + 5, d], [S.s0 - 5, d], [s, S.q1 + 5]]) { const p = XZ(a, b, {}), o = at(p.x, p.z, {}); assert.equal(o.state, 'flat'); assert.equal(o.y, run('LA_SEA_Y')); }
      }
    }
    // the pier's nearest corner (its square, turned as js/lacoast.js turns it) is well north of the patch
    const c = (() => { const p = run('laSheet(298, 700)'), a = -16 * Math.PI / 180, q = run('laSheet(180, 835)'), dx = q.x - p.x, dz = q.z - p.z; return run('laSurfSD')(p.x + dx * Math.cos(a) + dz * Math.sin(a), p.z - dx * Math.sin(a) + dz * Math.cos(a), {}); })();
    assert.ok(c.s > S.s1 + 80, `the pier is ${(c.s - S.s1).toFixed(0)} u off`);
    // the lines he walks down to swim and with a rented board (sheet rows 1100 and 1120): no wave there yet
    for (const py of [1100, 1120]) { const z = run('laSheet')(0, py).z, p = run('laSurfSD')(run('laBeachEdge')(z) - 6, z, {}); assert.ok(run("laSurfA")(p.s) < 0.1, `row ${py}`); }
  });

  it('gives board and body the height, the slope and the state of what is drawn', () => {
    const step = run('laSurfStep'), at = run('laSurfAt'), XZ = run('laSurfXZ'), seen = new Set();
    for (let t = 1000; t < 1060; t += 2.3) {
      step(t, 1);
      for (let i = 0; i < 80; i++) {
        const p = XZ(5 + i, 12 + (i * 37) % 110, {}), o = at(p.x, p.z, {}), e = 0.02;
        seen.add(o.state);
        const nx = (at(p.x + e, p.z, {}).y - at(p.x - e, p.z, {}).y) / (2 * e);
        if (o.state === 'green' && Math.abs(nx) < 1) assert.ok(Math.abs(nx - o.dx) < 0.12 + 0.1 * Math.abs(nx), `slope ${nx} and ${o.dx}`);
      }
    }
    assert.deepEqual([...seen].sort(), ['breaking', 'flat', 'green', 'white']);
  });

  it('the drawn rows go in order out to sea and hold the crests, whatever the time', () => {
    const plan = run('laSurfRowPlan()'), out = [], rows = run('laSurfRows'), step = run('laSurfStep'), N = run('laSurfNow');
    for (let t = 1000; t < 1200; t += 0.7) {
      step(t, 1); rows(plan, out);
      for (let i = 1; i < plan.length; i++) assert.ok(out[i] >= out[i - 1] - 1e-9 && out[i] <= 215, `row ${i} at ${t}`);
      for (const w of N.waves) if (w.D > 0 && w.D < 214) assert.ok(plan.some((p, i) => p.q !== undefined && Math.abs(out[i] - w.D) < 1e-6), `no lip on the crest at ${w.D}`);
    }
  });

  it('whatever a lens can see of the patch is drawn, and what is behind it is not', () => {
    const S = run(`laSurfNow.at = null; (() => { const plan = laSurfRowPlan(), cols = laSurfCols(1.75), S = { plan, cols, drawn: 9, rows: new Float32Array(plan.length), codes: plan.map(laSurfRowCode) }; S.plain = laSurfGeometry(cols, plan.length, 'balanced'); return S; })()`);
    const look = run('laSurfSeen'), rows = run('laSurfRows'), step = run('laSurfStep'), xz = run('laSurfXZ'), dOf = run('laSurfBend'), O = run('LA_ORIGIN'), sea = run('LA_SEA_Y'), colAt = run('laSurfColAt'), G = S.plain.userData;
    let rnd = 11, seen = 0, kept = 0, all = 0; const r = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647, v = new THREE.Vector3();
    for (let k = 0; k < 60; k++) {
      step(2000 + k * 7.3, 1); rows(S.plan, S.rows);
      const cam = new THREE.PerspectiveCamera(50, 1.78, 0.1, 3000), a = xz(-60 + 230 * r(), -40 + 220 * r(), {}), b = xz(-30 + 172 * r(), 150 * r(), {});
      cam.position.set(a.x + O.x, sea + 2 + 6 * r(), a.z + O.z); cam.lookAt(b.x + O.x, sea + 1, b.z + O.z); cam.updateMatrixWorld(true);
      look(S, cam); const on = new Set(); for (const g of S.plain.groups) { kept += g.count; for (let i = g.start; i < g.start + g.count; i++) on.add(S.plain.index.array[i]); } all += G.all - G.at;
      for (let row = 0; row < G.R; row++) for (let c = 0; c < G.C; c += 3) for (const y of [0, 3]) {
        const s = colAt(S, c), q = S.rows[row], p = xz(s, q - dOf(s, q), {}); v.set(p.x + O.x, sea + y, p.z + O.z).project(cam);
        if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1) { seen++; assert.ok(on.has(row * G.C + c), `row ${row}, column ${c}, view ${k}`); }
      }
    }
    assert.ok(seen > 5000, `${seen} corners in sight`); assert.ok(kept / all < 0.75, `${(kept / all).toFixed(2)} of it drawn`);
  });

  it('is heard with the wave that breaks, and not far from it', () => {
    const step = run('laSurfStep'), loud = run('laSurfLoud'), XZ = run('laSurfXZ'), here = XZ(50, -10, {}), far = XZ(700, 0, {}), L = [];
    for (let t = 1000; t < 1100; t += 0.5) { step(t, 1); L.push(loud(here.x, here.z)); assert.ok(loud(far.x, far.z) < 0.35 * Math.max(0.3, L[L.length - 1]) + 0.12); }
    assert.ok(Math.max(...L) > 1.7 * Math.min(...L), 'it swells and falls'); step(1000, 0); assert.equal(loud(here.x, here.z), 0);
  });

  it('the flat sea and the patch lie over each other by a hair only: both are seen through, and where both lay there was a pale strip', () => {
    const r = JSON.parse(run(`(() => { const w = laSurfHoleGeometry({ userData: { outline: [[-9000, -9000], [-9000, 9000], [9000, 9000], [9000, -9000]] } }).attributes.position, o = {}; let s0 = 1e9, s1 = -1e9, q1 = -1e9;
      for (let i = 0; i < w.count; i++) { if (Math.abs(w.getX(i)) > 8999) continue; laSurfSD(w.getX(i), w.getZ(i), o); s0 = Math.min(s0, o.s); s1 = Math.max(s1, o.s); q1 = Math.max(q1, o.d); } return JSON.stringify([s0 - LA_SURF.s0, LA_SURF.s1 - s1, LA_SURF.q1 - q1]); })()`));
    for (const over of r) assert.ok(over > 0.003 && over < 0.03, `${r} over the rim`);
  });

  it('the white water thins out along the coast to the end of the surf: no straight edge', () => {
    const worst = run(`(() => { let most = 0; for (let t = 1000; t < 1100; t += 0.9) { laSurfStep(t, 1); for (const q of [2, 6, 10, 14]) for (let s = -29; s < 141; s += 0.25) { if (s > 0 && s < 100) continue; most = Math.max(most, Math.abs(laSurfWater(s + 0.25, q, {}).foam - laSurfWater(s, q, {}).foam)); } } return most; })()`);
    assert.ok(worst < 0.4, `foam ${worst} apart within a quarter of a unit`);
  });

  it('the finer water round him covers its place once: no triangle of it over another', () => {
    const worst = run(`(() => { let most = 0; const S = { plan: laSurfRowPlan(), cols: 0 }; S.rows = new Float32Array(S.plan.length); S.codes = S.plan.map(laSurfRowCode);
      for (const level of ['high', 'balanced', 'fast']) { S.cols = laSurfCols(LA_SURF_LOOK[level].step); S.plain = laSurfGeometry(S.cols, S.plan.length, level); const G = S.plain.userData, I = S.plain.index.array, P = S.plain.attributes.position.array;
        for (let k = 0; k < 60; k++) { laSurfStep(1000 + k * 1.7, 1); laSurfRows(S.plan, S.rows); laSurfMark.s = k % 3 ? 139.4 - k * 0.7 : 20 + k; laSurfMark.q = 3 + k * 0.9; laSurfPiece(S, true); const [c0, c1, r0, r1] = G.out; let sum = 0;
          for (let i = G.at - G.use; i < G.at; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; sum += Math.abs((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1])) / 2; }
          const area = (laSurfColAt(S, c1) - laSurfColAt(S, c0)) * (S.rows[r1] - S.rows[r0]); most = Math.max(most, Math.abs(sum - area) / area); } } return most; })()`);
    assert.ok(worst < 1e-3, `${(worst * 100).toFixed(1)} % laid on twice`);
  });

  it('far off the grid thins out by gliding: a row or column is left out only once it lies on one that stays; whole with him on a board', () => {
    ctx.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 3000); ctx.renderer = { domElement: { height: 720 } };
    const r = run(`(() => { const out = { rows: [], off: 0, order: 0, glided: 0 }, P = laSurfPlace(), was = laSurfThinWant, on = laSurfMark.on; let want = 0; laSurfThinWant = () => want; laSurfMark.on = false;
      for (const level of ['high', 'balanced', 'fast']) {
        const plan = laSurfRowPlan(), cols = laSurfCols(LA_SURF_LOOK[level].step);
        const S = { plan, cols, level, thinCols: -1, rows: new Float32Array(plan.length), codes: plan.map(laSurfRowCode), codesNow: new Float32Array(plan.length), U: { surfCols: { value: Array.from({ length: 80 }, () => new THREE.Vector4()) } }, plain: laSurfGeometry(cols, plan.length, level) }, T = S.plain.userData.thin;
        const at = c => S.U.surfCols.value[c >> 2].getComponent(c & 3);
        out.rows.push(T.rows.map(v => v.length));
        for (let n = 0; n < 40; n++) for (const l of [0, 1]) for (const k of [0.3, 0.7, 1 - 1e-6]) {
          want = l + k; S.thinSeen = null; laSurfStep(1000 + n * 3.1, 1); laSurfRows(plan, S.rows); laSurfThin(S, 0);
          const R = S.rows, rows = T.rows[l]; for (let i = 1; i < rows.length; i++) out.order = Math.max(out.order, R[rows[i - 1]] - R[rows[i]]);
          if (k < 0.999) { out.glided++; continue; }
          for (const r of rows) if (T.rk[r] === l) out.off = Math.max(out.off, Math.abs(R[r] - R[T.rt[l][r]]), T.rk[T.rt[l][r]] > l ? 0 : 9);
          for (let c = 0; c < cols; c++) if (T.ck[c] === l) out.off = Math.max(out.off, Math.abs(at(c) - at(T.ct[l][c])), T.ck[T.ct[l][c]] > l ? 0 : 9);
        }
        laSurfMark.on = true; want = 2; S.thinSeen = null; laSurfThin(S, 0); out.board = Math.max(out.board || 0, S.thin); laSurfMark.on = false;
      }
      laSurfThinWant = was; laSurfMark.on = on; return out; })()`);
    for (const [a, b, c] of r.rows) assert.ok(a === 157 && b < a / 1.8 && c < b / 1.5, JSON.stringify(r.rows));
    assert.ok(r.off < 1e-3, `left out ${r.off} u from one that stays`); assert.ok(r.order < 1e-3, `rows ${r.order} u out of order`); assert.ok(r.glided > 0); assert.equal(r.board, 0);
  });

  it('thinned far off, a wave keeps its shape as it moves up a place: the water in the picture never jumps', () => {
    ctx.camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 3000); ctx.renderer = { domElement: { height: 720 } };
    const r = run(`(() => { const was = laSurfThinWant, on = laSurfMark.on, out = []; let want = 0; laSurfThinWant = () => want; laSurfMark.on = false; const o = {};
      for (const thin of [0, 1, 1.5, 2]) { want = thin; let most = 0, passed = 0, first = null, last = null;
        const plan = laSurfRowPlan(), cols = laSurfCols(LA_SURF_LOOK.balanced.step), S = { plan, cols, level: 'balanced', thinCols: -1, rows: new Float32Array(plan.length), codes: plan.map(laSurfRowCode), codesNow: new Float32Array(plan.length), U: { surfCols: { value: Array.from({ length: 80 }, () => new THREE.Vector4()) } }, plain: laSurfGeometry(cols, plan.length, 'balanced') }, T = S.plain.userData.thin;
        for (let f = 0; f < 30 * 40; f++) { const t = 1000 + f / 30; laSurfStep(t, 1); laSurfRows(plan, S.rows); laSurfThin(S, f * 1000 / 30); const w = laSurfNow.waves[laSurfNow.first].n; if (first !== null && w !== first) passed++; first = w;
          // the grid's own line of the water at s = 40, read off every unit from 20 u out
          const q = T.rows[S.thinSet].map(r => S.rows[r]), h = q.map(x => { laSurfWater(40, x, o); return o.h; }), line = []; let i = 0; for (let x = 20; x < 210; x++) { while (i < q.length - 2 && q[i + 1] < x) i++; const g = q[i + 1] - q[i]; line.push(h[i] + (h[i + 1] - h[i]) * (g > 1e-6 ? Math.min(1, Math.max(0, (x - q[i]) / g)) : 1)); }
          if (last && f > 60) for (let x = 0; x < line.length; x++) most = Math.max(most, Math.abs(line[x] - last[x])); last = line; }
        out.push([thin, most, passed]); }
      laSurfThinWant = was; laSurfMark.on = on; return out; })()`);
    for (const [thin, most, passed] of r) { assert.ok(passed >= 3, `only ${passed} waves moved up`); assert.ok(most < r[0][1] * 1.1, `thinned ${thin}: ${most.toFixed(2)} u in one picture, whole ${r[0][1].toFixed(2)}`); }
  });
});
