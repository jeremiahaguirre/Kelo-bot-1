'use strict';

// He puts the heavy stock for a north-building machine on the pallet in hangar parking bay 1 before the forklift
// comes (js/forklift.js forkliftSupplyDelivery). The pallet is there, under the load, from that moment: drawn in
// the bay where the forklift will pick it up, and the very pallet the forklift then lifts (no second one popping
// in, no load vanishing from his hands into nothing).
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
  run(`scene = new THREE.Scene(); buildWorkshop3D(); buildWorkshopHangar3D();`);
  return { ctx, run };
}

describe('forklift: the casting goes onto a pallet that is really in parking bay 1', () => {
  it('the pallet is drawn when he sets the load down, and the forklift lifts that same pallet', async () => {
    const { ctx, run } = loadReal();
    ctx.setTimeout = (f) => { f(); return 0; };
    run(`globalThis.__stops = null; showToast = () => {}; savePersistentBrainState = () => {};
      forkliftNorthBuildingDelivery = async (pd, what, opts) => { __stops = opts.before; return true; };`);
    await run(`forkliftSupplyDelivery('A1', 'big casting', () => { globalThis.__setDown = true; })`);
    await run(`(async () => { for (const st of __stops) await st.act({ say: () => {} }); })()`);
    const r = JSON.parse(run(`(() => {
      const src = forkliftPartsSpots({ id: 'north-delivery', site: {} }).sources[0], pick = flPoseForLoad(src, src.ry), stage = flLoadAt(pick);
      const pals = scene.children.filter(o => o === forkliftPartsPallet);
      const p = forkliftPartsPallet, at = p && p.parent === scene ? [p.position.x - WORKSHOP_SITE.x, p.position.z - WORKSHOP_SITE.z] : null;
      const plan = { stage, from: 'parking bay 1 in the hangar', legs: [{ poses: [pick] }] };
      const lifted = typeof flStagePallet === 'function' ? flStagePallet(plan, 'big casting') : null;
      return JSON.stringify({ setDown: Boolean(globalThis.__setDown), inScene: pals.length, at, stage: [stage.x, stage.z], same: lifted === p,
        palletsNow: scene.children.filter(o => o.userData && o.userData.isPallet).length });
    })()`));
    assert.equal(r.setDown, true, 'he set the load down');
    assert.equal(r.inScene, 1, 'a pallet is drawn in the scene as he sets the load on it');
    assert.ok(r.at && Math.hypot(r.at[0] - r.stage[0], r.at[1] - r.stage[1]) < 0.01, `at the spot the forklift picks it up: ${JSON.stringify(r)}`);
    assert.equal(r.same, true, 'the forklift lifts that same pallet');
    assert.equal(r.palletsNow, 1, 'and no second pallet appears');
  });
});
