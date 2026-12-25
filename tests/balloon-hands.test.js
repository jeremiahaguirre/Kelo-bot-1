'use strict';
// BUG-571: the balloon's Blender basket has a place to stand and no seat; the code-made burner lever stood in it as well, and as it rose his hand left the vent line for that
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/cabs.js'), 'utf8'), fn = src.match(/function cabGlbInterior\(m\) \{[\s\S]*?\n    \}/)[0];
const own = anchors => vm.runInNewContext(`${fn}; cabGlbInterior({ userData: { keloCab: { model: { userData: { anchors: A } } } } })`, { A: anchors, Boolean });
it('a cab with a seat or a place to stand has its own controls: no second ones made in code', () => { assert.equal(own({ hpoint: 1 }), true); assert.equal(own({ stand: 1 }), true); assert.equal(own({ step_1: 1 }), false); });
