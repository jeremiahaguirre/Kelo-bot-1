'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

// js/paintrender.js: a painting is worked out while the game plays. Oil held it up for 1.1 s in one go, gouache 1.3 s, the
// others 80 to 240 ms. The clock here is the work done (passes over the canvas, brush strokes, rows), not real time.
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'paintrender.js'), 'utf8');
function make() {
  const grad = { addColorStop() {} };
  const ctx2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(120) }) : k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : /^create/.test(String(k)) ? () => grad : k === 'measureText' ? () => ({ width: 9 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const ctx = vm.createContext({ console, Math, Uint8ClampedArray, document: { createElement: () => { const c = { width: 0, height: 0 }, x = ctx2d(); x.canvas = c; c.getContext = () => x; return c; } } });
  vm.runInContext(`var work = 0, since = 0, worst = 0, rests = 0, performance = { now: () => work };
    function setTimeout(f) { rests++; worst = Math.max(worst, work - since); Promise.resolve().then(() => { since = work; f(); }); }
    function clamp01(v) { return Math.max(0, Math.min(1, v)); }
    function makeRng() { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }`, ctx);
  vm.runInContext(src, ctx);
  vm.runInContext(`paintingSceneRef = () => ({ ref: artCanvas() });
    for (const [name, cost] of [['artBlur', 6], ['artValueNoise', 5], ['artChannels', 6], ['artPutChannels', 4], ['artBristleStroke', 0.4], ['artNearest', 0.0001]]) { const f = globalThis[name]; globalThis[name] = function () { work += cost; return f.apply(this, arguments); }; }`, ctx);
  return c => vm.runInContext(c, ctx);
}

describe('painting leaves the game its frames', () => {
  for (const medium of ['oil', 'acrylic', 'watercolour', 'gouache', 'pastel', 'ink', 'charcoal']) it(medium, async () => {
    const g = make();
    await g(`renderPaintingInMedium({ medium: '${medium}', subject: 'lake', seed: 's', q: 0.7, time: 'day', weather: 'clear', season: 'Summer' }, { progress: async () => {} })`);
    assert.ok(g('rests') > 2, 'rests ' + g('rests')); assert.ok(g('worst') < 75, `most work in one go: ${g('worst')} of ${g('work')}`);
  });
  it('a thumbnail or a test, with nothing to show it on, is made straight through', async () => {
    const g = make(); await g(`renderPaintingInMedium({ medium: 'ink', subject: 'lake', seed: 's', q: 0.7, time: 'day', weather: 'clear', season: 'Summer' })`);
    assert.equal(g('rests'), 0);
  });
});
