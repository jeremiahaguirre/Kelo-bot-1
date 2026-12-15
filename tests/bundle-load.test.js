const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeSandbox() {
  const noop = () => {};
  const el = () => ({
    style: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop,
    removeEventListener: noop,
    appendChild: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    getContext: () => ({
      fillRect: noop, fillText: noop, beginPath: noop, arc: noop, fill: noop,
      strokeRect: noop, drawImage: noop, moveTo: noop, lineTo: noop, closePath: noop,
      measureText: () => ({ width: 0 }),
      createImageData: (w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4) })
    }),
    setAttribute: noop,
    getAttribute: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
  });
  const threeCtor = () => new Proxy(function () {}, {
    construct() {
      return new Proxy({
        position: new THREE.Vector3(),
        rotation: new THREE.Vector3(),
        scale: new THREE.Vector3(1, 1, 1),
        userData: {},
        children: [],
        layers: { enable: noop, set: noop }
      }, { get(t, p) { return p in t ? t[p] : () => t; } });
    },
    get() { return threeCtor(); }
  });
  const THREE = new Proxy({}, {
    get(_, p) {
      if (p === 'Vector3') {
        return class {
          constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
          set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
          clone() { return new THREE.Vector3(this.x, this.y, this.z); }
          sub() { return this; }
          add() { return this; }
          addScaledVector() { return this; }
          normalize() { return this; }
          copy() { return this; }
          length() { return 1; }
        };
      }
      if (p === 'Color') {
        return class {
          set() { return this; }
          clone() { return this; }
          lerp() { return this; }
          copy() { return this; }
          convertSRGBToLinear() { return this; }
          multiplyScalar() { return this; }
          setHex() { return this; }
          getHex() { return 0; }
        };
      }
      return threeCtor();
    }
  });
  const ctx = {
    window: null, self: null, globalThis: null,
    addEventListener: noop, removeEventListener: noop,
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    document: {
      getElementById: el, querySelector: () => null, querySelectorAll: () => [],
      createElement: el, addEventListener: noop, removeEventListener: noop,
      head: el(), body: el(), documentElement: el()
    },
    navigator: { userAgent: 'node', serviceWorker: null },
    location: { href: 'http://localhost/', search: '', hash: '', origin: 'http://localhost', pathname: '/' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    performance: { now: () => 0 },
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class { observe() {} },
    URL, URLSearchParams,
    fetch: () => Promise.resolve({ ok: false }),
    Image: class {}, Audio: class {}, WebGLRenderingContext: class {},
    THREE,
    console: { log: noop, warn: noop, error: noop },
    Math, Date, JSON, Array, Object, Number, String, Boolean, Map, Set,
    Uint8Array, Float32Array, Int32Array, Uint8ClampedArray,
    Promise, Error, TypeError, RegExp
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  return ctx;
}

describe('concatenated bundle top-level initialization', () => {
  it('evaluates all main scripts and LA scripts in index.html order without TDZ or ReferenceError throws', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const mainScripts = [...html.matchAll(/<script\s+src="(\.\/js\/(?!vendor\/)[^"]+\.js)"/g)].map(m => m[1]);
    assert.ok(mainScripts.length > 50, 'expected main scripts in index.html');

    const mainCode = mainScripts.map(rel => `// --- ${rel} ---\n` + fs.readFileSync(path.join(ROOT, rel), 'utf8')).join('\n;\n');
    const ctx = makeSandbox();
    assert.doesNotThrow(() => {
      vm.runInNewContext(mainCode, ctx, { filename: 'kelo.bundle.js' });
    });

    const loader = fs.readFileSync(path.join(ROOT, 'js/laloader.js'), 'utf8');
    const laBlock = loader.match(/const LA_FILES\s*=\s*\[([\s\S]*?)\]/);
    assert.ok(laBlock, 'expected LA_FILES in js/laloader.js');
    const laScripts = [...laBlock[1].matchAll(/'(\.\/js\/[^']+\.js)'/g)].map(m => m[1]);
    assert.ok(laScripts.length >= 15, 'expected LA scripts in LA_FILES');
    // The wallet is main-bundle code: the orders board books into it whether or not LA is unlocked
    assert.ok(mainScripts.includes('./js/lawallet.js'), 'js/lawallet.js must be in the main bundle');
    assert.ok(!laScripts.includes('./js/lawallet.js'), 'js/lawallet.js must not load a second time with LA');

    const laCode = laScripts.map(rel => `// --- ${rel} ---\n` + fs.readFileSync(path.join(ROOT, rel), 'utf8')).join('\n;\n');
    assert.doesNotThrow(() => {
      vm.runInNewContext(laCode, ctx, { filename: 'kelo-la.bundle.js' });
    });
  });
});
