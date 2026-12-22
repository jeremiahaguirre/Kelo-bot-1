'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function createThreeStub() {
  class Vector2 {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    set(x, y) { this.x = x; this.y = y; return this; }
    clone() { return new Vector2(this.x, this.y); }
  }

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
    normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l); }
    clone() { return new Vector3(this.x, this.y, this.z); }
    applyAxisAngle() { return this; }
  }

  class Euler {
    constructor(x = 0, y = 0, z = 0, order = 'XYZ') { this.x = x; this.y = y; this.z = z; this.order = order; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    clone() { return new Euler(this.x, this.y, this.z, this.order); }
  }

  class Quaternion {
    constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
    setFromEuler() { return this; }
    clone() { return new Quaternion(this.x, this.y, this.z, this.w); }
  }

  class Color {
    constructor(c = 0xffffff) { this.r = 1; this.g = 1; this.b = 1; this.set(c); }
    set(c) {
      if (typeof c === 'number') {
        this.r = ((c >> 16) & 255) / 255;
        this.g = ((c >> 8) & 255) / 255;
        this.b = (c & 255) / 255;
      }
      return this;
    }
    clone() { return new Color().copy(this); }
    copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
    setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
    offsetHSL() { return this; }
    lerp() { return this; }
    getHex() { return 0xffffff; }
  }

  class Box3 {
    constructor(min = new Vector3(), max = new Vector3()) { this.min = min; this.max = max; }
    setFromObject() { return this; }
    getSize(t = new Vector3()) { return t.set(1, 1, 1); }
    getCenter(t = new Vector3()) { return t.set(0, 0, 0); }
    expandByObject() { return this; }
  }

  class Object3D {
    constructor() {
      this.position = new Vector3();
      this.rotation = new Euler();
      this.quaternion = new Quaternion();
      this.scale = new Vector3(1, 1, 1);
      this.children = [];
      this.userData = {};
      this.visible = true;
      this.parent = null;
    }
    add(...objs) {
      for (const o of objs) {
        if (o && typeof o === 'object') {
          o.parent = this;
          this.children.push(o);
        }
      }
      return this;
    }
    remove(o) {
      this.children = this.children.filter(c => c !== o);
      if (o) o.parent = null;
      return this;
    }
    traverse(fn) {
      fn(this);
      for (const c of this.children) {
        if (c && typeof c.traverse === 'function') c.traverse(fn);
      }
    }
    lookAt() {}
    updateMatrixWorld() {}
    getWorldPosition(t = new Vector3()) { return t.copy(this.position); }
  }

  class Group extends Object3D {}
  class Mesh extends Object3D {
    constructor(geometry = {}, material = {}) {
      super();
      this.geometry = geometry;
      this.material = material;
    }
  }

  const base = {
    Vector2,
    Vector3,
    Euler,
    Quaternion,
    Color,
    Box3,
    Object3D,
    Group,
    Mesh,
    DoubleSide: 2,
    FrontSide: 0,
    BackSide: 1,
    SRGBColorSpace: 'srgb',
    MathUtils: {
      clamp: (v, min, max) => Math.max(min, Math.min(max, v)),
      lerp: (a, b, t) => a + (b - a) * t,
      degToRad: d => d * Math.PI / 180,
      radToDeg: r => r * 180 / Math.PI
    }
  };

  const GenericClass = function () { return new Object3D(); };
  return new Proxy(base, {
    get(target, prop) {
      if (prop in target) return target[prop];
      return GenericClass;
    }
  });
}

function createStorageStub() {
  const map = new Map();
  return {
    getItem(k) { return map.has(String(k)) ? map.get(String(k)) : null; },
    setItem(k, v) { map.set(String(k), String(v)); },
    removeItem(k) { map.delete(String(k)); },
    clear() { map.clear(); },
    key(i) { return Array.from(map.keys())[i] ?? null; },
    get length() { return map.size; }
  };
}

function createElementStub(tag = 'div') {
  const listeners = new Map();
  const attrs = new Map();
  const el = {
    tagName: String(tag).toUpperCase(),
    style: {},
    dataset: {},
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    checked: false,
    disabled: false,
    children: [],
    width: 160,
    height: 160,
    classList: {
      _set: new Set(),
      add(...cls) { cls.forEach(c => this._set.add(c)); },
      remove(...cls) { cls.forEach(c => this._set.delete(c)); },
      toggle(c, force) {
        if (force === undefined) {
          if (this._set.has(c)) { this._set.delete(c); return false; }
          this._set.add(c); return true;
        }
        if (force) this._set.add(c); else this._set.delete(c);
        return Boolean(force);
      },
      contains(c) { return this._set.has(c); }
    },
    setAttribute(k, v) { attrs.set(String(k), String(v)); },
    getAttribute(k) { return attrs.has(String(k)) ? attrs.get(String(k)) : null; },
    removeAttribute(k) { attrs.delete(String(k)); },
    hasAttribute(k) { return attrs.has(String(k)); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (!listeners.has(type)) return;
      listeners.set(type, listeners.get(type).filter(f => f !== fn));
    },
    dispatchEvent(ev) {
      const list = listeners.get(ev && ev.type) || [];
      list.forEach(fn => fn(ev));
      return true;
    },
    appendChild(child) { el.children.push(child); return child; },
    removeChild(child) { el.children = el.children.filter(c => c !== child); return child; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getContext() {
      const grad = { addColorStop() {} };
      return {
        fillStyle: '',
        strokeStyle: '',
        font: '',
        textAlign: '',
        textBaseline: '',
        shadowColor: '',
        shadowBlur: 0,
        shadowOffsetY: 0,
        createLinearGradient: () => grad,
        fillRect() {},
        strokeRect() {},
        clearRect() {},
        fillText() {},
        drawImage() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        arc() {},
        fill() {},
        stroke() {},
        save() {},
        restore() {},
        translate() {},
        rotate() {},
        scale() {}
      };
    },
    toDataURL() { return 'data:image/jpeg;base64,stub'; }
  };
  return el;
}

function createDocumentStub() {
  const listeners = new Map();
  const elementsById = new Map();
  const body = createElementStub('body');
  const head = createElementStub('head');
  const documentElement = createElementStub('html');
  return {
    body,
    head,
    documentElement,
    readyState: 'complete',
    _elementsById: elementsById,
    getElementById(id) { return elementsById.get(String(id)) || null; },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement(tag) { return createElementStub(tag); },
    createTextNode(t) { return { textContent: String(t) }; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (!listeners.has(type)) return;
      listeners.set(type, listeners.get(type).filter(f => f !== fn));
    },
    dispatchEvent(ev) {
      const list = listeners.get(ev && ev.type) || [];
      list.forEach(fn => fn(ev));
      return true;
    }
  };
}

function createGameContext(files = [], extraGlobals = {}) {
  const localStorage = createStorageStub();
  const sessionStorage = createStorageStub();
  const document = createDocumentStub();
  const winListeners = new Map();

  const sandbox = {
    console,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Error,
    TypeError,
    RangeError,
    SyntaxError,
    RegExp,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    structuredClone: typeof structuredClone === 'function' ? structuredClone : (x => JSON.parse(JSON.stringify(x))),
    performance: { now: () => Date.now() },
    // js/scene.js keloClock and keloPoseTime, by the plain clock (loading js/scene.js puts the real ones in their place)
    keloClock: () => { const t = sandbox.performance.now(); return () => sandbox.performance.now() - t; },
    keloPoseTime: () => sandbox.performance.now() / 1000,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    THREE: createThreeStub(),
    localStorage,
    sessionStorage,
    document,
    navigator: { userAgent: 'node-test' },
    location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/' },
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    SpeechSynthesisUtterance: class SpeechSynthesisUtterance {
      constructor(text) {
        this.text = text;
        this.rate = 1;
        this.pitch = 1;
        this.volume = 1;
        this.voice = null;
      }
    },
    speechSynthesis: {
      getVoices: () => [],
      speak() {},
      cancel() {},
      addEventListener() {}
    },
    Image: class Image {
      set src(_v) { if (typeof this.onload === 'function') this.onload(); }
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, []);
      winListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      if (!winListeners.has(type)) return;
      winListeners.set(type, winListeners.get(type).filter(f => f !== fn));
    },
    dispatchEvent(ev) {
      const list = winListeners.get(ev && ev.type) || [];
      list.forEach(fn => fn(ev));
      return true;
    },
    ...extraGlobals
  };

  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;

  const ctx = vm.createContext(sandbox);
  // A file loaded without js/floors.js and js/lamap.js: a plain stand-in for the floor's look (the real one replaces it when loaded)
  vm.runInContext(`function floorMaterial(key, o = {}) { const m = new THREE.MeshStandardMaterial({ color: o.color === undefined ? 0xffffff : o.color, roughness: 0.8, ...o.extra }); m.userData = Object.assign(m.userData || {}, { floor: key, laTile: 3 }); return m; }
    function laFloor(key, o) { return floorMaterial(key, o); }`, ctx);

  for (const rel of files) {
    loadScript(ctx, rel);
  }

  return ctx;
}

function loadScript(ctx, relPath) {
  const absPath = path.resolve(ROOT, relPath);
  const code = fs.readFileSync(absPath, 'utf8');
  return vm.runInContext(code, ctx, { filename: absPath });
}

function runInCtx(ctx, code) {
  return vm.runInContext(code, ctx);
}

function getState(ctx) {
  return vm.runInContext('state', ctx);
}

module.exports = {
  ROOT,
  createThreeStub,
  createStorageStub,
  createElementStub,
  createDocumentStub,
  createGameContext,
  loadScript,
  runInCtx,
  getState
};
