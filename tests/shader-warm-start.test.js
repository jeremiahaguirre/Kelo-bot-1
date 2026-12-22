'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/shaderwarm.js before the first picture: the game runs a few frames with nothing drawn, every material is prepared
// once with the lamps as they are then, the finished shaders are taken up in slices, and only then is the world drawn
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'shaderwarm.js'), 'utf8');
function make({ slow = 0, noAsync = false } = {}) {
  const timers = [], hooks = [], log = [];
  const ctx = vm.createContext({ timers, hooks, log, console, document: { hidden: false }, slow, noAsync });
  vm.runInContext(`
    var window = globalThis, t = 1000, performance = { now: () => t };
    function setTimeout(f, ms) { timers.push({ f, at: t + ms }); }
    function keloEveryFrame(f) { hooks.push(f); }
    class Group { constructor() { this.children = []; this.userData = {}; } add(o) { this.children.push(o); o.parent = this; } }
    var THREE = { Group }, scene = Object.assign(new Group(), { onBeforeRender() {}, traverse() {} }), camera = { layers: {} };
    var postComposer = null, keloShaderWarmup = { t0: 1000, ms: null, frame: null };
    var linked = [], programs = Array.from({ length: 6 }, (_, i) => ({ isReady: () => i !== 5 || t >= 1400, getUniforms() { t += 7; linked.push(i); } }));
    var renderer = { info: { programs, render: { frame: 4 } }, properties: { get: () => ({}) }, target: null, getRenderTarget() { return this.target; }, setRenderTarget(x) { this.target = x; }, compile() {} };
    if (!noAsync) renderer.compileAsync = () => { log.push('prepared'); return { then(ok) { ok(); return { then(a) { done = a; } }; } }; };
    var done = null;
    function renderWorld() { log.push('drawn'); }
  `, ctx);
  vm.runInContext(src, ctx);
  // (the promise in the start, run by hand: prepared, then slices)
  vm.runInContext('function frame(ms) { t += ms; hooks.forEach(f => f(t)); renderWorld(); }', ctx);
  return { run: c => vm.runInContext(c, ctx), log, timers };
}
const settle = () => new Promise(r => setImmediate(r));

describe('shaders are ready before the first picture', () => {
  it('draws nothing until they are, then draws; the shaders are taken up in slices', async () => {
    const g = make();
    g.run('renderer.compileAsync = () => { log.push("prepared"); return Promise.resolve(); }; shaderWarmHold(); frame(500); frame(16); frame(16);');
    assert.deepEqual(g.log, [], 'the first uneven frames only run the game');
    g.run('frame(16);');
    assert.deepEqual(g.log, ['prepared']);
    await settle();
    const first = g.run('linked.length');
    assert.ok(first >= 1 && first < 5, 'a slice, not all at once: ' + first);
    for (let i = 0; i < 300 && !g.log.includes('drawn'); i++) { g.run('{ const x = timers.shift(); if (x.at > t + 1000) timers.push(x); else x.f(); t += 1; }'); await settle(); if (g.run('!shaderWarmFirst.hold')) g.run('frame(16)'); }
    assert.equal(g.run('linked.length'), 6); assert.ok(g.run('t') >= 1400, 'one still being made by the driver is waited for');
    assert.deepEqual([...g.log].slice(0, 2), ['prepared', 'drawn']);
    assert.equal(g.run('keloShaderWarmup.frame'), 4); assert.ok(g.run('keloShaderWarmup.ms') > 0);
  });
  it('never holds the world back more than 6 s, nor where shaders cannot be prepared', () => {
    const g = make();
    g.run('renderer.compileAsync = () => new Promise(() => {}); shaderWarmHold(); frame(16); frame(16); frame(16); frame(16); frame(16);');
    assert.deepEqual(g.log, []);
    assert.equal(g.timers[0].at, 7000); g.timers[0].f(); g.run('frame(16)');
    assert.deepEqual(g.log, ['drawn']);
    const h = make({ noAsync: true }); h.run('shaderWarmHold(); renderWorld();'); assert.deepEqual(h.log, ['drawn']);
    const k = make(); k.run('KELO_SHADER_WARM_OFF = true; shaderWarmHold(); renderWorld();'); assert.deepEqual(k.log, ['drawn']);
  });
  it('a new shader during play is taken up as soon as the driver has it, within the frame budget', () => {
    const g = make();
    g.run('t = 2000; var all = shaderWarmLink(4);');
    assert.equal(g.run('all'), false); assert.equal(g.run('linked.length'), 1);
    g.run('while (!shaderWarmLink(4)) t += 16;'); assert.equal(g.run('linked.length'), 6);
  });
  it('without the parallel compile extension a new shader is left alone until the driver has passed a fence', () => {
    const g = make();
    // (three.js says "ready" at once there; asking for the uniforms then is what stands still)
    g.run(`var passed = false, fences = 0, asked = 0, gl = { SIGNALED: 1, fenceSync() { fences++; return {}; }, flush() {}, deleteSync() {}, getSyncParameter() { asked++; return passed ? 1 : 0; } };
      renderer.getContext = () => gl; renderer.extensions = { has: () => false }; t = 2000; var a = shaderWarmLink(4), b = shaderWarmLink(4);`);
    assert.deepEqual([g.run('a'), g.run('b'), g.run('linked.length')], [false, false, 0], 'nothing is waited for');
    assert.equal(g.run('fences'), 1, 'one fence for all of them');
    g.run('passed = true; for (let i = 0; i < 20; i++) shaderWarmLink(4);'); assert.equal(g.run('linked.length'), 6);
    const h = make(); h.run('var fences = 0; renderer.getContext = () => ({ fenceSync() { fences++; } }); renderer.extensions = { has: () => true }; t = 2000; shaderWarmLink(4);');
    assert.equal(h.run('fences'), 0, 'with it, the driver says so itself'); assert.equal(h.run('linked.length'), 1);
  });
});
