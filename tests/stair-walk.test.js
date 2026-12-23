'use strict';

// He takes stairs a stair's way (js/kelo-ik.js keloFlight...): each flight of the Workshop and of the north building is read off its
// drawn treads, his step is a whole number of them, no higher than 0.45 u, and every foot comes down on a tread. And at the head
// of the Workshop's stairs he has room to turn: 0.55 from the front glass and from the rails' ends.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.join(__dirname, '..');

// The main bundle in a node vm with the real three.js (the buildings are measured, not stand-ins)
function loadReal() {
  const THREE = require('three');
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, p) => p in t ? t[p] : (p === 'measureText' ? () => ({ width: 10 })
    : /ImageData$/.test(p) ? (w = 1, h = 1) => ({ data: new Uint8ClampedArray(4 * Math.max(1, w | 0) * Math.max(1, h | 0)) })
      : /Gradient$|Pattern$/.test(p) ? () => ({ addColorStop() {} }) : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
  const el = () => ({ style: {}, width: 64, height: 64, classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, addEventListener: noop,
    removeEventListener: noop, appendChild: noop, querySelector: () => null, querySelectorAll: () => [], getContext: () => ctx2d, setAttribute: noop,
    getAttribute: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) });
  let now = 0;
  const ctx = { addEventListener: noop, removeEventListener: noop, innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    document: { getElementById: el, querySelector: () => null, querySelectorAll: () => [], createElement: el, createElementNS: el, addEventListener: noop,
      removeEventListener: noop, head: el(), body: el(), documentElement: el() },
    navigator: { userAgent: 'node' }, location: { href: 'http://localhost/', search: '', hash: '', origin: 'http://localhost', pathname: '/' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => now }, requestAnimationFrame: noop, cancelAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }), ResizeObserver: class { observe() {} }, IntersectionObserver: class { observe() {} },
    URL, URLSearchParams, fetch: () => Promise.resolve({ ok: false }), Image: class {}, Audio: class {}, WebGLRenderingContext: class {},
    THREE, console: { log: noop, warn: noop, error: noop }, Math, Date, JSON, Array, Object, Number, String, Boolean, Map, Set,
    Uint8Array, Uint16Array, Uint32Array, Float32Array, Int32Array, Uint8ClampedArray, Promise, Error, TypeError, RegExp };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  ctx.__setNow = v => { now = v; };
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\s+src="(\.\/js\/(?!vendor\/)[^"]+\.js)"/g)].map(m => m[1]);
  vm.createContext(ctx);
  vm.runInContext(scripts.map(r => fs.readFileSync(path.join(ROOT, r), 'utf8')).join('\n;\n'), ctx, { filename: 'kelo.bundle.js' });
  const run = c => vm.runInContext(c, ctx);
  // (the things near a box, without the frames js/solid.js takes to list them: every mesh of the two buildings)
  run(`scene = new THREE.Scene(); buildWorkshop3D(); if (!wnBuilt.north) buildNorthBuilding3D(); scene.updateMatrixWorld(true);
    globalThis.__all = []; const _b = new THREE.Box3(); [wsGroup, wnBuilt.north].forEach(g => g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.isInstancedMesh) { _b.setFromObject(o); __all.push({ o, geo: o.geometry, m: o.matrixWorld.elements, b: [_b.min.x, _b.min.y, _b.min.z, _b.max.x, _b.max.y, _b.max.z] }); } }));
    solidNear = (x0, y0, z0, x1, y1, z1) => __all.filter(r => r.b[0] < x1 && r.b[3] > x0 && r.b[1] < y1 && r.b[4] > y0 && r.b[2] < z1 && r.b[5] > z0);
    solidOwn = () => [];`);
  return run;
}

describe('stairs: a step is so many treads, and every foot comes down on one', () => {
  const run = loadReal();
  const flights = JSON.parse(run(`(() => {
    const out = [], S = WORKSHOP_SITE, N = NORTH_BUILDING;
    const walk = (name, pts) => { for (let i = 1; i < pts.length; i++) { if (Math.abs(pts[i].y - pts[i - 1].y) < 0.15) continue;
      const F = keloFlightBetween(pts[i - 1], pts[i]); if (!F) { out.push({ name, none: true }); continue; }
      const feet = []; let o = { x: F.x - F.dx * 0.2, z: F.z - F.dz * 0.2 };
      for (let s = 0; s < F.h; s += F.k * F.run) { const p = keloFlightFoot(F, F.x + F.dx * s, F.z + F.dz * s, o.x, o.z); if (!p) { feet.push(null); continue; } const at = q => (q.x - F.x) * F.dx + (q.z - F.z) * F.dz;
        feet.push({ s: at(p), y: p.y, on: F.treads.some(T => Math.abs(T.y - p.y) < 1e-6 && at(p) > T.a && at(p) < T.b), step: at(p) - at(o) }); o = p; }
      out.push({ name, n: F.treads.length, run: F.run, k: F.k, rise: Math.abs(pts[i].y - pts[i - 1].y) / F.h * F.run * F.k, v: F.v, feet }); } };
    [[1, 2], [2, 3], [3, 2], [2, 1]].forEach(([a, b]) => walk('Workshop ' + a + ' to ' + b, wsStairWaypoints(a, b).map(p => ({ x: S.x + p.x, y: WORKSHOP_PAD_Y + p.y, z: S.z + p.z }))));
    [[1, 2], [3, 4], [2, 1]].forEach(([a, b]) => walk('north ' + a + ' to ' + b, northStairPath(a, b).map(p => ({ x: N.x + p.x, y: p.y, z: N.z + p.z }))));
    return JSON.stringify(out);
  })()`));
  it('reads all fourteen flights off their drawn treads', () => {
    assert.equal(flights.length, 14);
    flights.forEach(f => { assert.ok(!f.none, `${f.name}: no flight read`); assert.ok(f.n >= 10, `${f.name}: ${f.n} treads`); });
  });
  it('a step is no higher than 0.45 u, and he goes slower than on the flat', () => flights.forEach(f => {
    assert.ok(f.rise <= 0.45, `${f.name}: ${f.rise.toFixed(2)} a step`); assert.ok(f.v < 1.2 && f.v > 0.4, `${f.name}: ${f.v}`); }));
  it('every foot comes down on a tread, one step on from the other', () => flights.forEach(f => f.feet.forEach((p, i) => {
    assert.ok(p && p.on, `${f.name}, step ${i}: not on a tread`); assert.ok(p.step > 0.04 && p.step <= f.k * f.run * 1.5 + 0.16, `${f.name}, step ${i}: ${p.step.toFixed(2)}`); })));
  it('a way with a point on every tread, and a stretch of landing before it, is one flight', () => {
    const r = JSON.parse(run(`(() => { const N = NORTH_BUILDING, p = northStairPath(1, 2).map(q => ({ x: N.x + q.x, y: q.y, z: N.z + q.z })), i = p.findIndex((q, k) => k && Math.abs(q.y - p[k - 1].y) > 0.15), a = p[i - 1], b = p[i];
      const pts = [p[i - 2]]; for (let k = 0; k <= 10; k++) pts.push({ x: a.x + (b.x - a.x) * k / 10, y: a.y + (b.y - a.y) * k / 10, z: a.z + (b.z - a.z) * k / 10 }); pts.push(p[i + 1]);
      const F = keloFlightOn(pts, 2, pts[1]), G = keloFlightOn(pts, 7, pts[6]); return JSON.stringify({ n: F && F.treads.length, run: F && F.run, k: F && F.k, flat: keloFlightOn(pts, 12, pts[11]), late: G && G.k }); })()`));
    assert.ok(r.n >= 10 && Math.abs(r.run - 0.448) < 0.01 && r.k === 1, JSON.stringify(r)); assert.equal(r.flat, null); assert.equal(r.late, 1);
  });
  it("has room to turn at the head of the Workshop's stairs and half way", () => {
    const g = JSON.parse(run('JSON.stringify({ head: WS_STAIR_HEAD, end: WS_STAIR_Z0 - WS_STAIR_RAIL, glass: 7.42, turn: WS_STAIR_TURN, foot: WS_STAIR_Z1 })'));
    assert.ok(g.glass - g.head >= 0.55 && g.head - g.end >= 0.55, JSON.stringify(g)); assert.ok(g.foot - g.turn >= 0.35, JSON.stringify(g));
  });
});
