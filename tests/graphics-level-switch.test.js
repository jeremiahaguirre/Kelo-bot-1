'use strict';
// Changing the Graphics level in play (js/perf.js levelSwitch) and the post chain's buffers (js/look.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

function world({ frame = 10, compile } = {}) {
  const src = read('perf.js'), from = src.indexOf('const levelSwitch ='), to = src.indexOf('// --- Frame times on screen');
  assert.ok(from > 0 && to > from);
  const log = [], raf = [], timers = [];
  const el = { width: 100, height: 50, parentElement: { getBoundingClientRect: () => ({ left: 0, top: 0 }), clientLeft: 0, clientTop: 0 }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 50 }), after: c => { log.push('cover up'); c.up = true; } };
  const ctx = vm.createContext({
    log, performance, requestAnimationFrame: f => raf.push(f), setTimeout: (f, ms) => timers.push([f, ms]),
    document: { hidden: false, createElement: () => ({ style: {}, getContext: () => ({ drawImage: () => log.push('copied') }), remove: () => log.push('cover gone') }) },
    renderer: { domElement: el, info: { render: { frame } }, getRenderTarget: () => null, setRenderTarget() {}, compileAsync: compile }, scene: {}, camera: {}
  });
  vm.runInContext('function renderWorld() { log.push("drawn"); }\nfunction applyGraphicsLevel() { log.push("applied"); }\n' + src.slice(from, to) + '\nthis.api = { levelSwitch, apply: () => applyGraphicsLevel(), draw: () => renderWorld() };', ctx);
  return { ...ctx.api, log, timers, flush: () => { while (raf.length) raf.shift()(); } };
}

describe('changing the Graphics level in play', () => {
  it('keeps the last picture up, draws nothing half ready, and shows the new one when its shaders are', async () => {
    let ready; const w = world({ compile: () => new Promise(r => { ready = r; }) });
    w.apply();
    assert.deepEqual([...w.log], ['drawn', 'copied', 'cover up', 'applied']);
    w.draw(); assert.equal(w.log.filter(x => x === 'drawn').length, 1);
    ready(); await new Promise(r => setImmediate(r));
    w.draw(); assert.equal(w.log.filter(x => x === 'drawn').length, 2);
    w.flush(); w.timers.filter(t => t[1] < 1000).forEach(t => t[0]());
    assert.ok(w.log.includes('cover gone'));
  });
  it('goes on by itself when the driver never answers, and when preparing fails', async () => {
    const w = world({ compile: () => new Promise(() => {}) });
    w.apply(); assert.equal(w.levelSwitch.waiting, true);
    w.timers.find(t => t[1] >= 1000)[0](); assert.equal(w.levelSwitch.waiting, false);
    const f = world({ compile: () => { throw new Error('no'); } }); f.apply(); assert.equal(f.levelSwitch.waiting, false);
  });
  it('two changes in a row: one still picture, and the first one finishing does not end the second', async () => {
    const done = []; const w = world({ compile: () => new Promise(r => done.push(r)) });
    w.apply(); w.apply();
    assert.equal(w.log.filter(x => x === 'cover up').length, 1);
    done[0](); await new Promise(r => setImmediate(r)); assert.equal(w.levelSwitch.waiting, true);
    done[1](); await new Promise(r => setImmediate(r)); assert.equal(w.levelSwitch.waiting, false);
  });
  it('while the world is still starting it is applied straight away', () => {
    const w = world({ frame: 0, compile: () => assert.fail('not yet') });
    w.apply(); assert.deepEqual([...w.log], ['applied']);
  });
});

describe('the post chain', () => {
  const src = read('look.js'), post = src.slice(src.indexOf('setupPostProcessing = function'), src.indexOf('const lookSunScreen'));
  it('smooths edges (4x) where the world is drawn, and only there', () => {
    assert.match(post, /const worldInComposer = !\(q\.ao && THREE\.N8AOPass\);/);
    assert.match(post, /samples: worldInComposer \? 4 : 0, depthBuffer: worldInComposer/);
    assert.match(post, /const beauty = new THREE\.WebGLRenderTarget\([^)]*samples: 4/);
    assert.match(post, /if \(q\.ao && THREE\.N8AOPass\) \{/); // the same condition picks who draws the world
  });
});
