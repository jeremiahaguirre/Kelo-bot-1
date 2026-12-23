'use strict';

// Where he gets off (js/vehicles.js vehOutSpot): never in something drawn beside the vehicle, like the yard's bollards, which are in no list of
// obstacles. And the e-scooter comes home from a practice ride wheeled in at its dock, not left standing across it (js/skills.js).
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


describe('off a vehicle, beside what stands there', () => {
  const run = loadReal();
  const off = post => JSON.parse(run(`(() => { solid.pass = 2; keloFloorAt = () => 0; worldObstacles.length = 0; const own = new THREE.Group(); vehicleMeshes.t = own;
    const P = ${JSON.stringify(post)}; solidAround = () => P ? [{ o: new THREE.Group(), i: -1, round: P[2], x: P[0], z: P[1], b: [P[0] - P[2], 0, P[1] - P[2], P[0] + P[2], 1, P[1] + P[2]] }] : [];
    const v = { id: 't', name: 'A pickup truck', x: 0, z: 0, rotY: 0 }; return JSON.stringify([vehOutSpot(v, { x: 0, z: 0 }, { x: 0.4, z: -2.6 }), SOLID.R]); })()`));
  it('free there: the very place beside the door', () => { assert.deepEqual(off(null)[0], { x: 0.4, z: -2.6 }); });
  it('a post there: beside it, clear of it, on the same side and as far out', () => {
    for (const post of [[0.4, -2.6, 0.13], [0.3, -2.4, 0.13], [0.55, -2.8, 0.13]]) {
      const [q, R] = off(post);
      assert.ok(Math.hypot(q.x - post[0], q.z - post[1]) >= post[2] + R, `clear of the post: ${JSON.stringify(q)}`);
      assert.ok(q.z < -1.9, 'on the same side'); assert.ok(Math.hypot(q.x, q.z) >= Math.hypot(0.4, 2.6) - 0.16, 'not nearer to the truck'); assert.ok(Math.hypot(q.x, q.z) <= 3.2 + 1e-9, 'within his reach of it');
    }
  });
});

describe('the e-scooter at its dock', () => {
  const run = loadReal();
  it('home from a practice ride: ridden to behind the dock, wheeled in by hand, plugged in', async () => {
    const r = JSON.parse(await run(`(async () => { const did = []; renderVehicles3D = () => {}; scooterDockShow = () => {}; keloWalkUpTo = async () => true; scooterWheelIn = async () => { did.push('wheeled'); return true; };
      driveVehicle = async (v, to) => { did.push([to.x, to.z].map(q => +q.toFixed(2)).join()); v.x = to.x; v.z = to.z; return true; }; state.riding = null;
      const v = { id: 's', kind: 'scooter', name: 'Stand-up electric scooter', x: 60, z: 0, plugged: false }; const ok = await scooterRideHome(v, 'home'); const b = scooterDockLine(3);
      return JSON.stringify({ did, ok, plugged: v.plugged, behind: [b.x, b.z].map(q => +q.toFixed(2)).join() }); })()`));
    assert.deepEqual(r.did, [r.behind, 'wheeled']); assert.equal(r.ok, true); assert.equal(r.plugged, true);
  });
  it('standing across the dock, as an older game left it: he takes it from where it stands', async () => {
    const r = await run(`(async () => { let went = 0; choreGo = async () => { went++; return true; }; choreStand = async () => { went++; return false; }; smFree = () => null; vehicleMeshes.s = new THREE.Group();
      const at = async rotY => { went = 0; await scooterRollOut({ id: 's', x: SCOOTER_DOCK.x, z: SCOOTER_DOCK.z, rotY }); return went > 0; }; state.botPos = { x: 0, z: 0 };
      return JSON.stringify([await at(SCOOTER_DOCK.rotY), await at(SCOOTER_DOCK.rotY + Math.PI / 2)]); })()`);
    assert.equal(r, '[true,false]');
  });
});
