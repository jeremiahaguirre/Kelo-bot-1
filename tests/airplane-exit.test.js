'use strict';

// Out of the airplane he steps down clear of its own struts (js/vehicles.js boardingSpotOwn): the nearest place to the one beside his seat where
// his body is off everything drawn of it. And he does not walk to an aircraft further off than where he is going (travelTo).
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
  return run;
}

describe('out of the airplane, and to it', () => {
  const run = loadReal();
  it('beside a strut, never in it, and on the side asked for', () => {
    const r = JSON.parse(run(`(() => { const m = new THREE.Group(), add = (w, h, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); o.position.set(x, y, z); m.add(o); };
      add(0.1, 2, 4, 0, 1.6, -2); add(6, 0.1, 1, 0, 2.8, 0); m.position.set(40, 3, -7); m.rotation.y = 1.1; const seat = { x: 0, z: 0 };
      return JSON.stringify([boardingSpotOwn(m, seat, -1), boardingSpotOwn(m, seat, 1)]); })()`));
    const [a, b] = r; assert.ok(a && b);
    assert.ok(a.z < -0.6 && Math.abs(a.x) - 0.05 >= 0.3, `clear of the strut: ${JSON.stringify(a)}`); assert.ok(Math.hypot(a.x, a.z + 1.9) < 0.6, 'no further than need be');
    assert.ok(Math.abs(b.x) < 1e-6 && Math.abs(b.z - 1.9) < 1e-6, `free there: where it always was, ${JSON.stringify(b)}`);
  });
  it('an aircraft further off than the goal is left where it stands, a near one is taken', async () => {
    const went = (heli, goal = 40) => run(`(async () => { const took = []; driveVehicle = async v => { took.push(v.kind); return true; }; waitForArrival = async () => true; readyToOperate = () => true; safeToFly = () => true; canDriveThere = () => true;
      state.botPos = { x: 0, z: 0 }; state.vehicles = [{ id: 'h', kind: 'air', name: 'A helicopter', x: ${heli}, z: 0 }]; await travelTo({ x: ${goal}, z: 0 }, 'a way'); return took.join(); })()`);
    assert.equal(await went(110), ''); assert.equal(await went(8, 400), 'air');
    assert.equal(await went(8), '', 'and none for 40 u: 8 s on foot, sooner there than the rotor is up (rideWorthIt, js/vehicles.js)');
  });
});
