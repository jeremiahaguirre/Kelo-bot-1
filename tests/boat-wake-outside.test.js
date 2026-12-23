'use strict';
// A boat's spray starts at its stem and its wake rings behind its transom, outside the hull (BUG-463)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('spray and wake begin outside the hull, whatever the boat is long', () => {
  const { run } = loadBundle();
  for (const half of [2.94, 3.9, 4.16]) { const r = JSON.parse(run(`vsExtent = () => ({ x0: -${half}, x1: ${half}, half: 1 }); JSON.stringify(boatEnds({ id: 'b' }, {}))`));
    assert.ok(r.stem > half && r.stem < half + 0.3); assert.ok(r.stern - 0.36 > half, 'the ring begins clear of the transom'); }
});
