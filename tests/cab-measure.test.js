// The measure of getting in and out counts every touch (BUG-541): the one before it left out what it called "boarding", and the paver's column with it
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const page = fs.readFileSync(path.join(__dirname, '../scripts/solid-page.js'), 'utf8'), part = page.slice(page.indexOf('// --- THE measure'), page.indexOf('// His forearms and hands while he walks (at work'));
describe('the measure of getting in and out', () => {
  it('looks at all of him', () => { for (const p of ['trunk', 'head', 'thigh', 'shin', 'sole', 'arm', 'forearm', 'hand']) assert.match(part, new RegExp(`'${p}[ ']`), p); });
  it('leaves no touch out by its kind, only the three that are named, each with a depth', () => {
    assert.doesNotMatch(part, /boarding|HOLDS|\bhow\b/); assert.match(part, /CAB_OK = \{ hand: 0\.05, sole: 0\.03, seat: 0\.06 \}/); assert.equal((part.match(/\bok = '\w+'/g) || []).length, 3);
    assert.match(part, /CAB_NOSEAT = [^;,]*ctl[^;,]*column/, 'a control is never the seat');
  });
  it('takes every shape of the vehicle itself, whatever it is called, and all 24 vehicles', () => { assert.match(part, /function cabOwn/); assert.equal(require('../scripts/solid-cabs.cjs').NAMES.length, 24); });
});
