'use strict';
// BUG-505: the pier's carousel round its horses (assets/models/la-vehicles/carousel.glb) and its horses from further off (carousel-horse-far.glb), against what
// js/lacoast.js expects of them: the platform he steps up on, the posts, the poles' places; that nothing hangs in the air; what they cost to draw.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { read, shapes, loose, THREE } = require('./machine-attach.js');
const src = fs.readFileSync(path.join(__dirname, '../js/lacoast.js'), 'utf8'), of = n => shapes(read(path.join(__dirname, '../assets/models/la-vehicles/' + n + '.glb')));
const A = of('carousel'), H = of('carousel-horse-far'), U = 1.6, near = (a, b, d, m) => assert.ok(Math.abs(a - b) <= d, `${m}: ${a.toFixed(3)}, not ${b}`);
const node = (S, re) => S.filter(s => re.test(s.name)), pts = S => S.flatMap(s => s.T.flat()).map(p => p.map(c => c * U)), faces = S => S.reduce((n, s) => n + s.T.length, 0), max = (L, f) => L.reduce((m, p) => Math.max(m, f(p)), -Infinity), min = (L, f) => -max(L, p => -f(p));
const round = p => Math.hypot(p[0], p[2]), TURN = /^Turn(Paint|Gold|Mirror|Bulb)$/, STAY = /^Stay(Paint|Gold|Mirror|Bulb)$/;
// how far a loose group is from everything else, metres (as tests/vehicle-holds.test.js)
function gap(G, S) {
  const mine = new Set(G), tri = new THREE.Triangle(), q = new THREE.Vector3(), p = new THREE.Vector3(), off = (a, b) => Math.hypot(...[0, 1, 2].map(k => Math.max(0, a.lo[k] - b.hi[k], b.lo[k] - a.hi[k]))); let best = 1;
  const go = (X, Y) => { for (const t of Y.T) { tri.set(...t.map(c => new THREE.Vector3(...c))); for (const u of X.T) for (const c of u) { tri.closestPointToPoint(p.set(...c), q); best = Math.min(best, q.distanceTo(p)); } } };
  for (const [d, a, b] of G.flatMap(a => S.filter(b => !mine.has(b)).map(b => [off(a, b), a, b])).sort((x, y) => x[0] - y[0])) { if (d >= best || best < .002) break; go(a, b); go(b, a); }
  return best;
}
describe('the carousel', () => {
  for (const [n, a, b] of [['near', TURN, STAY], ['further off', /^TurnFar/, /^StayFar/], ['from far off', /^TurnDist/, /^StayDist/]]) {
    const T = pts(node(A, a)), S = pts(node(A, b));
    it(`${n}: the platform is 7.2 u in radius and 0.4 high, where he steps up and walks`, () => {
      const low = T.filter(p => p[1] < 0.5 && round(p) > 2.6); near(max(low, round), 7.2, 0.03, 'its rim'); near(max(low, p => p[1]), 0.4, 0.012, 'its top'); assert.ok(min(T, p => p[1]) >= 0, 'in the deck');
      assert.ok(!T.some(p => p[1] > 0.42 && p[1] < 5.2 && round(p) > 2.5), 'something stands between the horses');
    });
    it(`${n}: eight posts at 8.0 u, clear of what turns, the gate to the south free`, () => {
      const foot = S.filter(p => p[1] < 5); for (let k = 0; k < 8; k++) { const t = (k + 0.5) / 8 * Math.PI * 2, x = Math.cos(t) * 8, z = Math.sin(t) * 8; assert.ok(foot.some(p => Math.hypot(p[0] - x, p[2] - z) < 0.24), 'no post ' + k); }
      assert.ok(foot.every(p => [0, 1, 2, 3, 4, 5, 6, 7].some(k => Math.hypot(p[0] - Math.cos((k + 0.5) / 4 * Math.PI) * 8, p[2] - Math.sin((k + 0.5) / 4 * Math.PI) * 8) < 0.25)), 'something but posts below 5 u');
      assert.ok(max(T.filter(p => p[1] < 6.3), round) < 7.4, 'what turns meets a post'); near(max(S, p => p[1]), 13.6, 0.05, 'its top');
    });
    it(`${n}: nothing hangs in the air, turning part and standing part each by itself`, () => {
      for (const re of [a, b]) { const G = node(A, re), bad = loose(G).map(l => [gap(G.filter(s => l.names.has(s)), G), l]).filter(([d]) => d >= (n === 'from far off' ? .05 : .008))   /* (seen from 24 m and more, where that is under three dots) */; assert.equal(bad.length, 0, bad.slice(0, 8).map(([d, l]) => `${(d * 1000).toFixed(0)} mm ${l.name} x${l.n} at ${l.at} cm`).join('; ')); }
    });
  }
  it('every pole goes up into the ceiling, at its lowest too', () => {
    const LOW = +/low: ([\d.]+)/.exec(src)[1], top = max(pts(node(H, /^Mid$/)), p => p[1]), C = pts(node(A, TURN)).filter(p => Math.abs(round(p) - Math.hypot(5.4, 0.46)) < 0.3 && p[1] > 6); assert.ok(0.4 + LOW + top > min(C, p => p[1]), 'a pole ends in the air');
    const high = 0.4 + LOW + 0.76 + top, R = node(A, /^StayPaint$/).flatMap(s => s.T).filter(t => t.every(p => p[1] * U > 6.6 && p[1] * U < 8.7 && Math.hypot(p[0], p[2]) * U > 2.2)); let low = 99;
    for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, x = Math.cos(a) * 5.42 / U, z = Math.sin(a) * 5.42 / U; let y = -1; for (const t of R) { const [p, q, r] = t, D = (q[2] - r[2]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[2] - r[2]); if (Math.abs(D) < 1e-9) continue; const u = ((q[2] - r[2]) * (x - r[0]) + (r[0] - q[0]) * (z - r[2])) / D, v = ((r[2] - p[2]) * (x - r[0]) + (p[0] - r[0]) * (z - r[2])) / D; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) y = Math.max(y, (u * p[1] + v * q[1] + (1 - u - v) * r[1]) * U); } low = Math.min(low, y); }
    assert.ok(low > high, `a pole comes ${(high - low).toFixed(2)} u through the canopy`);
  });
  it('what it costs: drawn near, further off, its shadow; the horses', () => {
    assert.ok(faces(node(A, TURN)) + faces(node(A, STAY)) < 42000); assert.ok(faces(node(A, /Far/)) < 27000); assert.ok(faces(node(A, /Dist/)) < 13500); assert.ok(faces(node(A, /Shade/)) < 1000);
    assert.ok(faces(node(H, /^Mid$/)) < 2700 && faces(node(H, /^Far$/)) < 900 && faces(node(H, /^Shade$/)) < 260 && faces(node(H, /^Block$/)) < 60);
  });
  it('it is painted from the outside in, so that little is painted twice: what faces out furthest comes first', () => {
    for (const s of node(A, /^(Turn|Stay)(Far|Dist)?Paint$/)) {
      const out = s.T.map(([a, b, c]) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); return l < 1e-9 ? null : [0, 1, 2].reduce((q, k) => q + ((a[k] + b[k] + c[k]) / 3 * U - (k === 1 ? 3.4 : 0)) * n[k] / l, 0); }).filter(q => q !== null);
      let low = Infinity, back = 0; for (const q of out) { if (q > low + 0.5) back++; low = Math.min(low, q); } assert.ok(back < out.length * 0.01, `${s.name}: ${back} of ${out.length} come after what they cover`);
    }
  });
  it('it is drawn before the town, its horses before it, the nearest first; one form at a time, with room between coming and going', () => {
    assert.match(src, /o\.renderOrder = -1/); assert.match(src, /m\.renderOrder = -2/); assert.match(src, /dist\[row\[k - 1\]\] > dist\[q\]/);
    const f = new Function(/const LA_CAROUSEL_FAR = .*?;/.exec(src)[0] + /function laCarouselForm.*\n/.exec(src)[0] + 'return laCarouselForm')();
    assert.deepEqual([f(5, -1), f(50, -1), f(13.5, 0), f(13.5, 1), f(14.5, 0), f(12.5, 1), f(38, 1), f(38, 2), f(40, 1), f(36, 2), f(5, 2)], [0, 2, 0, 1, 1, 0, 1, 2, 2, 1, 0]);
  });
  it('its shaders leave out what gives no light, and find the lines of three.js they change', () => {
    const cut = n => new RegExp('function ' + n + '\\(sh\\) \\{[\\s\\S]*?\\n    \\}').exec(src)[0], [dark, matt] = new Function('THREE', cut('laDarkLightsOut') + cut('laMattPaint') + 'return [laDarkLightsOut, laMattPaint]')(THREE);
    const sh = () => ({ fragmentShader: '#include <lights_fragment_begin>\n#include <lights_fragment_maps>' }), a = sh(), b = sh(); dark(a); matt(b);
    assert.equal((a.fragmentShader.match(/if \( directLight\.visible && directLight\.color != vec3\( 0\.0 \) \) RE_Direct\(/g) || []).length, 4); assert.equal((a.fragmentShader.match(/dot\( geometryNormal, directLight\.direction \) > 0\.0/g) || []).length, 4);
    assert.match(b.fragmentShader, /iblRadiance = iblIrradiance \* RECIPROCAL_PI/); assert.ok(a.fragmentShader.includes('#include <lights_fragment_maps>'));
  });
  it('the horse from further off has the size of the carved one', () => {
    const N = pts(node(of('carousel-horse'), /^(Coat|Hair|Cloth|Trim|Brass)$/)); for (const re of [/^Mid$/, /^Far$/]) { const M = pts(node(H, re)); for (const k of [0, 1, 2]) { near(max(M, p => p[k]), max(N, p => p[k]), 0.06, re + ' ' + 'xyz'[k]); near(min(M, p => p[k]), min(N, p => p[k]), 0.06, re + ' ' + 'xyz'[k]); } }
  });
  it('a horse changes its look with room between coming and going, and the ridden one is the carved one', () => {
    const f = new Function(/const LA_HORSE_NEAR = .*?;/.exec(src)[0] + /function laHorseLevel.*\n/.exec(src)[0] + 'return laHorseLevel')();
    assert.deepEqual([f(4, 1), f(5.7, 0), f(5.7, 1), f(6.2, 0), f(11, 1), f(11, 2), f(11.5, 1), f(10.4, 2)], [0, 0, 1, 1, 1, 2, 2, 1]); assert.match(src, /cr\.rider === i \? 0 : laHorseLevel/);
  });
});
