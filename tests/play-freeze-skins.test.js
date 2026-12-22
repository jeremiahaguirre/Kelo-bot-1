'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

// js/skinsui.js: the pictures of his skins (World tab) are made while the game plays. Each used to be built, its shaders
// made anew, drawn, read back and packed in ONE frame (up to 333 ms), and went on with the menu closed.
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'skinsui.js'), 'utf8');
function make(skins = 6) {
  const ctx = vm.createContext({ console, Map, Set, Math, Uint8Array });
  vm.runInContext(`
    var window = globalThis, raf = [], work = [], frame = 0, made = [], open = true, alive = new Map(), images = 0;
    function requestAnimationFrame(f) { raf.push(f); return raf.length; } function cancelAnimationFrame() {} function setTimeout(f) { raf.push(f); }
    function did(what) { work.push({ frame, what }); }
    var tab = { classList: { contains: () => false } }, menu = { classList: { contains: () => !open } };
    var ctx2d = { createImageData: (w, h) => ({ data: new Uint8Array(w * h * 4) }), putImageData() {}, clearRect() {}, drawImage() {} };
    var document = { addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getElementById: id => id === 'tab-world' ? tab : id === 'sideMenu' ? menu : null,
      createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d, toDataURL() { did('pack'); return 'data:'; } }) };
    class V { constructor() { this.x = 0; this.y = 1; this.z = 0; } set() {} }
    class Obj { constructor() { this.children = []; this.parent = null; this.position = new V(); this.rotation = new V(); } add(...o) { o.forEach(c => { if (c.parent) c.parent.remove(c); this.children.push(c); c.parent = this; }); } remove(o) { this.children = this.children.filter(c => c !== o); o.parent = null; } traverse(f) { f(this); this.children.forEach(c => c.traverse(f)); } updateMatrixWorld() {} lookAt() {} updateProjectionMatrix() {} }
    class Box { setFromObject() { this.min = { x: -1, y: 0 }; this.max = { x: 1, y: 2 }; return this; } }
    class RT { constructor(w, h) { this.width = w; this.height = h; } dispose() {} }
    var THREE = { Scene: Obj, Group: Obj, HemisphereLight: Obj, DirectionalLight: Obj, AmbientLight: Obj, PerspectiveCamera: Obj, WebGLRenderTarget: RT, OutputPass: class { render() {} }, Box3: Box, Color: class {}, MathUtils: { degToRad: x => x / 57 } };
    // the renderer's rule: a shader lives as long as a material uses it
    var props = new Map(), scene = null;
    function programFor(m) { if (props.get(m)) return; const k = m.key; let p = alive.get(k); if (!p) { p = { cacheKey: k, used: 0 }; alive.set(k, p); made.push(k); did('shader'); } p.used++; props.set(m, { currentProgram: p }); }
    class Mat { constructor(key) { this.key = key; } dispose() { const p = props.get(this); if (p) { props.delete(this); if (--p.currentProgram.used === 0) alive.delete(p.currentProgram.cacheKey); } } }
    function each(o, f) { (o.mats || []).forEach(f); o.children.forEach(c => each(c, f)); }
    var renderer = { info: { programs: { get length() { return made.length; } } }, properties: { get: m => props.get(m) || {} }, shadowMap: {}, getRenderTarget: () => null, setRenderTarget() {}, getClearColor: c => c, getClearAlpha: () => 0, setClearColor() {}, clear() {},
      compile(s) { s.children.forEach(o => [].concat(o.material).forEach(programFor)); }, render(s) { did('draw'); if (s.children.filter(c => c.mats).length !== 1) throw new Error('figures in the picture: ' + s.children.filter(c => c.mats).length); each(s, programFor); }, readRenderTargetPixels() {} };
    var SHADER_WARM = { LINK_MS: 4 }; function shaderWarmLink() { return true; }
    var KELO_SKINS = Array.from({ length: ${skins} }, (_, i) => ({ id: 's' + i }));
    var ${['keloGroup', 'keloBody', 'keloHead', 'keloLeftArm', 'keloRightArm', 'keloLeftElbow', 'keloRightElbow', 'keloLeftHand', 'keloRightHand', 'keloLeftLeg', 'keloRightLeg', 'keloLeftKnee', 'keloRightKnee', 'keloLeftFoot', 'keloRightFoot', 'keloLeftEye', 'keloRightEye', 'keloMouth', 'keloCheeks', 'keloAntenna', 'keloDrillToolGroup', 'keloDrillBitMesh', 'keloWeldTorchGroup', 'keloWeldTipGlow', 'keloSkinBuilt', 'keloSkinRig'].join(' = null, ')} = null;
    function buildKelo1Character3D() { did('build'); keloGroup = new Obj(); keloGroup.mats = ['shell', 'shell', 'glass', 'eye', 'chrome', 'badge'].map(k => new Mat(k)); keloGroup.add(...keloGroup.mats.map(m => Object.assign(new Obj(), { isMesh: true, material: m }))); keloLeftArm = new Obj(); keloRightArm = new Obj(); keloLeftElbow = new Obj(); keloRightElbow = new Obj(); keloHead = new Obj(); keloSkinBuilt = { M: {}, update() {} }; }
    function keloDisposeTree(g) { return new Set(g.mats); }
    function run(n) { while (n-- > 0 && raf.length) { frame++; const q = raf; raf = []; q.forEach(f => f()); } }
  `, ctx);
  vm.runInContext(src, ctx);
  return c => vm.runInContext(c, ctx);
}

describe('the pictures of his skins never hold up the game', () => {
  it('makes each shader once for all the skins, not again for every skin', () => {
    const g = make(); g('queueSkinThumbs(); run(200)');
    assert.equal(g('skinUI.thumbs.size'), 6);
    assert.deepEqual([...g('made')].sort(), ['badge', 'chrome', 'eye', 'glass', 'shell']);
    assert.equal(g('skinUI.kept.size'), 5, 'one material kept for each shader, no more');
  });
  it('builds, prepares, draws and packs in different frames', () => {
    const g = make(); g('queueSkinThumbs(); run(200)');
    const by = {}; for (const w of g('work')) (by[w.frame] ||= new Set()).add(w.what);
    for (const [f, s] of Object.entries(by)) assert.equal(s.size, 1, 'frame ' + f + ': ' + [...s]);
    const n = {}; for (const w of g('work')) if (w.what === 'shader') n[w.frame] = (n[w.frame] || 0) + 1;
    assert.ok(Math.max(...Object.values(n)) <= 2, 'at most two new shaders a frame');
  });
  it('stops with the menu closed and goes on where it was', () => {
    const g = make(); g('queueSkinThumbs(); run(9); open = false; run(100)');
    const n = g('skinUI.thumbs.size'); assert.ok(n >= 1 && n < 6, String(n));
    g('open = true; queueSkinThumbs(); run(200)'); assert.equal(g('skinUI.thumbs.size'), 6);
  });
  it('a turning preview open meanwhile never shows up in a card, nor a card in it', () => {
    const g = make(); g('var P = buildKeloFigure("p"), cv = document.createElement("canvas"); cv.width = cv.height = 10; drawKeloFigure(P, 0, cv); queueSkinThumbs(); for (let i = 0; i < 80; i++) { run(1); drawKeloFigure(P, 0, cv); }');
    assert.equal(g('skinUI.thumbs.size'), 6);
  });
});
