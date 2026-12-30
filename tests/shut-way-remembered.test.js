'use strict';
// js/solid.js solidYardFar: a gap found shut is remembered while he gets no nearer to the same place. Forgotten 34 u off, he went to and fro between two
// shut gaps by the railway, 972 u in 200 s, and never took the third way (now there in 50 s)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'solid.js'), 'utf8'), a = src.indexOf('const SOLID_KEEP'), b = src.indexOf('function* solidYardSteps');
const make = () => new Function(`const SOLID_YARD = { FAR: 34 }, solidYard = { goal: null }, state = { targetPos: { x: 100, z: 0 } }; ${src.slice(a, b)} return { far: solidYardFar, state };`)();
it('no nearer for a while: all he has seen; getting on, or sent elsewhere: only what is near', () => {
  const g = make(); assert.equal(g.far({ x: 0, z: 0 }, 0), 34);
  for (let t = 1; t <= 60; t++) assert.equal(g.far({ x: t, z: 0 }, t * 1000), 34, 'an ordinary walk');
  assert.equal(g.far({ x: 50, z: 20 }, 70000), 34); assert.equal(g.far({ x: 60, z: -20 }, 76000), 160, 'to and fro');
  g.state.targetPos = { x: 0, z: 90 }; assert.equal(g.far({ x: 60, z: -20 }, 77000), 34, 'another place');
});
