'use strict';
// js/scene.js keloClock and keloTween: one slow frame must not move a thing on by a second's worth (it did: his airplane
// and he went 4 units in one frame as he pushed it out); with the tab hidden the plain clock counts.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('a hitch counts for a tenth of a second; a hidden tab for all of it', async () => {
  const { ctx, run } = loadBundle();
  await run(`(async () => {
    let now = 0; const keep = performance.now; performance.now = () => now;
    const frames = [16, 16, 1500, 16, 16, 16, 900, 16]; let i = 0;
    keloNextFrame = async () => { now += frames[i++ % frames.length]; };
    const ks = []; await keloTween(1000, k => { ks.push(k); });
    document.hidden = true; const c = keloClock(); now += 5000; const hidden = c();
    document.hidden = false; const d = keloClock(); now += 5000; const shown = d();
    performance.now = keep;
    globalThis.__c = JSON.stringify({ step: Math.max(...ks.slice(1).map((k, n) => k - ks[n])), end: ks[ks.length - 1], hidden, shown });
  })()`);
  const r = JSON.parse(ctx.__c);
  assert.ok(r.step <= 0.1 + 1e-9, `largest step ${r.step}`);
  assert.equal(r.end, 1); assert.equal(r.hidden, 5000); assert.equal(r.shown, 100);
});
