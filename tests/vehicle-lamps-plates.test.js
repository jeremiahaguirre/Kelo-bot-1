'use strict';
// What was wrong on the fourth sheet, looked for in the files themselves (LOOK-6): number plates sunk in their bumper, no red lamp to be seen at the back,
// a wheel outside its arch, a hood pinched where the two halves meet, real makers' marks. Looked at as the eye does: straight on, the first face it meets.
const { it, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'assets/models');
const T = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function open(file) {   // [{ part, mat, p: [three corners], c: linear colour }]
  const b = fs.readFileSync(path.join(DIR, file + '.glb')), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(28 + n);
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = T[a.componentType], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], s = v.byteStride || k * A.BYTES_PER_ELEMENT, off = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), out = []; for (let q = 0; q < a.count; q++) out.push(Array.from(new A(bin.buffer.slice(off + q * s, off + q * s + k * A.BYTES_PER_ELEMENT)))); return out; };
  const up = new Map(); J.nodes.forEach((d, i) => (d.children || []).forEach(c => up.set(c, i))); const out = [];
  J.nodes.forEach((d, i) => {
    if (d.mesh === undefined) return; const at = [0, 0, 0]; let part = d.name;
    for (let q = i; q !== undefined; q = up.get(q)) { const t = J.nodes[q].translation; if (t) t.forEach((v, k) => { at[k] += v; }); if (J.nodes[q].mesh === undefined) part = J.nodes[q].name; if (J.nodes[q].rotation && Math.abs(J.nodes[q].rotation[3]) < .9999) return; }
    for (const p of J.meshes[d.mesh].primitives) {
      const P = acc(p.attributes.POSITION), I = acc(p.indices).flat(), M = J.materials[p.material], base = (M.pbrMetallicRoughness || {}).baseColorFactor || [1, 1, 1, 1], C = p.attributes.COLOR_0 !== undefined ? acc(p.attributes.COLOR_0) : null;
      for (let q = 0; q < I.length; q += 3) out.push({ part, mat: M.name, p: [0, 1, 2].map(k => P[I[q + k]].slice(0, 3).map((v, x) => v + at[x])), c: C ? C[I[q]].slice(0, 3).map(v => v / 255) : base.slice(0, 3) });
    }
  });
  return out;
}
// the first face met by an eye that looks along axis a (0: x, 2: z) from `from` (+1: from the front or the right) at the place (u: the other level axis, y)
function sees(F, a, from) {
  const u = a === 0 ? 2 : 0, L = F.map(f => { const q = f.p.map(p => [p[u], p[1], p[a]]); return { f, q, lo: [0, 1].map(k => Math.min(...q.map(p => p[k]))), hi: [0, 1].map(k => Math.max(...q.map(p => p[k]))) }; });
  return (x, y) => {
    x += 1.3e-5; y += 1.7e-5; let best = null, at = -Infinity;
    for (const { f, q: [A, B, C], lo, hi } of L) {
      if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1]) continue; const D = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(D) < 1e-13) continue;
      const s = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / D, t = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / D; if (s < 0 || t < 0 || s + t > 1) continue;
      const d = from * (s * A[2] + t * B[2] + (1 - s - t) * C[2]); if (d > at) { at = d; best = f; }
    }
    return best && { f: best, at: at * from };
  };
}
const red = c => c[0] > .4 && c[1] < .06 && c[2] < .06, plate = c => c.every(v => v > .85) || c[2] > .5 && c[0] < .1, lin = h => [16, 8, 0].map(s => { const v = ((h >> s) & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const LA = ['sedan', 'parked-sedan', 'coupe', 'pickup', 'city-bus', 'food-truck', 'car-carrier'].map(n => 'la-vehicles/' + n), HOME = ['pickup', 'dumptruck', 'graintruck', 'mixer', 'lowloader'].map(n => 'vehicles/' + n), files = new Map(), of = n => { if (!files.has(n)) files.set(n, open(n)); return files.get(n); };
describe('what real vehicles have', () => {
  for (const n of [...LA, ...HOME]) it(`${n}: a red lamp left and right is seen from behind`, () => {
    const F = of(n).filter(f => !/^Sig_/.test(f.part)), look = sees(F, 0, -1), seen = { left: 0, right: 0 };
    for (let z = -1.6; z <= 1.6; z += .02) for (let y = .3; y < 2.2; y += .02) { const h = look(z, y); if (h && red(h.f.c)) seen[z < 0 ? 'left' : 'right'] += 4; }
    assert.ok(seen.left >= 40 && seen.right >= 40, `cm2 of red: left ${seen.left}, right ${seen.right}`);
  });
  for (const n of LA) it(`${n}: its number plates lie flat in front of their panel, front and rear`, () => {
    const F = of(n); for (const from of [1, -1]) {
      // (the plate: the flat whitish face that is .1 m high or more and twice as wide)
      const all = F.filter(f => plate(f.c) && f.c[0] > .85 && f.p.every(p => Math.abs(p[0] - f.p[0][0]) < 1e-3) && Math.sign(f.p[0][0]) === from), box = {};
      for (const f of all) { const y = f.p.map(p => p[1]), z = f.p.map(p => p[2]), w = Math.max(...z) - Math.min(...z), h = Math.max(...y) - Math.min(...y); if (h > .09 && h < .16 && w > .25 && w < .32) { const k = f.p[0][0] * from; if (!(box.x > k)) Object.assign(box, { x: k, y0: Math.min(...y), y1: Math.max(...y), z0: Math.min(...z), z1: Math.max(...z) }); } }
      assert.ok(box.x, `no plate ${from > 0 ? 'in front' : 'behind'}`); const look = sees(F.filter(f => !/^Sig_/.test(f.part)), 0, from); let ok = 0, all_ = 0;
      for (let i = 1; i < 30; i++) for (let j = 1; j < 14; j++) { all_++; const h = look(box.z0 + (box.z1 - box.z0) * i / 30, box.y0 + (box.y1 - box.y0) * j / 14); if (h && plate(h.f.c) && Math.abs(h.at * from - box.x) < .006) ok++; }
      assert.ok(ok / all_ > .97, `${from > 0 ? 'front' : 'rear'}: ${(100 * ok / all_).toFixed(0)} % of it is seen`);
    }
  });
  for (const [n, R, xs, sill] of [['sedan', .345, [1.4375, -1.4375], .3], ['parked-sedan', .345, [1.4375, -1.4375], .3], ['coupe', .34375, [1.3625, -1.3625], .3], ['pickup', .40, [1.8375, -1.8375], .5], ['city-bus', .50, [3.594, -2.844], .4], ['food-truck', .40, [2.0625, -1.625], .5]]) it(`${n}: every wheel stands in the middle of its arch`, () => {
    const F = of('la-vehicles/' + n), body = F.filter(f => /^(Body|Cabin)/.test(f.part) && /Paint|TruckCab|BusStripe/.test(f.mat));
    for (const s of [1, -1]) { const look = sees(body, 2, s), half = Math.max(...body.flatMap(f => f.p.map(p => p[2]))) * .86, wall = (x, y) => { const h = look(x, y); return h && Math.abs(h.at) > half * .9; }; for (const c of xs) {
      for (let a = 25; a <= 155; a += 5) { const t = a * Math.PI / 180, x = c + R * .99 * Math.cos(t), y = R + R * .99 * Math.sin(t); if (y > sill) assert.ok(!wall(x, y), `paint over the tyre at ${a} degrees of the wheel at ${c}`); }
      const y = R + .12, gap = d => { let g = 0; while (g < .4 && !wall(c + d * (R * .9 + g), y)) g += .002; return g; }, g = [gap(1), gap(-1)]; assert.ok(Math.abs(g[0] - g[1]) < .02 && g[0] < .25, `gaps before and behind the wheel at ${c}: ${g.map(v => (v * 100).toFixed(1))} cm`);
    } }
  });
  for (const n of ['sedan', 'parked-sedan', 'pickup']) it(`${n}: the hood falls evenly from its middle to the fenders, no ridge or pinch`, () => {
    const F = of('la-vehicles/' + n).filter(f => f.mat === 'CarPaint'), tops = F.map(f => ({ f, x: f.p.map(p => p[0]), z: f.p.map(p => p[2]) }));
    const high = (x, z) => { let m = -1; for (const { f, x: X, z: Z } of tops) { if (Math.min(...X) > x || Math.max(...X) < x || Math.min(...Z) > z || Math.max(...Z) < z) continue; const [A, B, C] = f.p, D = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(D) < 1e-12) continue; const s = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / D, t = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / D; if (s >= 0 && t >= 0 && s + t <= 1) m = Math.max(m, s * A[1] + t * B[1] + (1 - s - t) * C[1]); } return m; };
    const nose = n === 'pickup' ? 2.7 : 2.2; for (let x = 1.45; x < nose; x += .0713) for (const s of [1, -1]) { let was = high(x, .003 * s); for (let z = .053; z < .8; z += .05) { const y = high(x, z * s); if (y < 0) break; assert.ok(y <= was + .004, `at x ${x.toFixed(2)}, z ${(z * s).toFixed(2)} it rises ${((y - was) * 100).toFixed(1)} cm`); was = y; } }
  });
  it('no maker\'s name or model number is written on a vehicle: KELO, or what the thing is', () => {
    const OK = /^(KELO.*|KD5|KG140|KT12|8T|80 T|WATER|RECOVERY|OVERSIZE LOAD|WING|56V|1033|33  OCEAN PARK|PACIFIC AUTO|KUBER ?|VALLEY - LA LINE)$/, bad = [];
    for (const d of ['vehicles', 'la-vehicles', 'buildings']) for (const f of fs.readdirSync(path.join(ROOT, 'tools/blender', d)).filter(f => f.endsWith('.py'))) for (const m of fs.readFileSync(path.join(ROOT, 'tools/blender', d, f), 'utf8').matchAll(/\b(?:text|plate_on)\((?:[^'()\n]|\([^()\n]*\))*'([^']+)'/g)) if (!/^[a-z-]/.test(m[1]) && !OK.test(m[1])) bad.push(`${f}: ${m[1]}`);
    assert.deepEqual(bad, []);
  });
});
it('the Kuber says FREE or HIRED, never both: two parts in its file, and the ride turns the sign as he gets in and once he is out', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/la-vehicles/coupe.glb')), J = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)));
  for (const n of ['Sign_FREE', 'Sign_HIRED']) assert.ok(J.nodes.some(o => o.name === n), n);
  const s = fs.readFileSync(path.join(__dirname, '../js/lalife.js'), 'utf8'), ride = s.slice(s.indexOf('async function laKuberRide('));
  const at = ['laKuberDoor(car, true)', 'sign(true)', "laKuberSeatClip('in')", "laKuberSeatClip('out')", 'sign(false)', 'laKuberGo(W, d, away)'].map(t => ride.indexOf(t));
  assert.ok(at.every((v, i) => v > 0 && (!i || v > at[i - 1])), at.join());
});
describe('the low-loader by day', () => {
  it('its headlamp pods are black: their polished backs threw the sun back and looked like lamps left on', () => {
    const near = open('vehicles/lowloader').filter(t => t.p.every(p => p[0] > 3.45 && p[0] < 3.72 && p[1] > 1.28 && p[1] < 1.56 && Math.abs(p[2]) > .68 && Math.abs(p[2]) < 1.16));
    assert.ok(near.length > 40, 'pods found: ' + near.length); assert.deepEqual([...new Set(near.filter(t => /chrome|steel/.test(t.mat) || (/paint|metal/.test(t.mat) && Math.min(...t.c) > .5)).map(t => t.mat))], []);
  });
});
