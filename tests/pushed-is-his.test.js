'use strict';
// js/solid.js: what he pushes is his, with the goods on it and the gloves he has on, for every last check and for his planner's map. The roller that stood still while he worked went
// on that map, he looked for a way round his own roller, found none, and went on without regard for its width, along the railway platform's edge (BUG-805)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('what he pushes, its goods and the gloves on his hands are his; let go or laid down they are things', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { const g = n => { const o = new THREE.Group(); o.name = n; return o; }, tool = g('roller'), load = g('goods'), L = g('leatherGlove left'), R = g('leatherGlove right'), has = o => solidOwn().includes(o), all = () => [tool, load, L, R].map(has);
    const set = workGloves.leather; set.left = { group: L, at: 'on' }; set.right = { group: R, at: 'on' }; pushHeld = { key: 'roller', group: tool, goods: { group: load } }; const held = all();
    pushHeld = { key: 'roller', group: tool }; const empty = all(); pushHeld = null; set.left.at = set.right.at = 'cart'; return JSON.stringify({ held, empty, free: all() }); })()`));
  assert.deepEqual(r, { held: [true, true, true, true], empty: [true, false, true, true], free: [false, false, false, false] });
});
it('his planner\'s map is looked at anew without it as soon as he takes hold of it, and with it again when he lets go', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { const tool = new THREE.Group(), Y = solidYard, out = []; state.riding = null; state.botPos = { x: 20, z: -40 }; solid.pass = 3; solid.put = false; rayFastBuild = rayFastBuild || (() => {});
    const look = () => { Y.from = { x: 20, z: -40, far: 1 }; const was = Y.from; solidYardFrame(); out.push([Y.push === tool, Y.from !== was]); }; pushHeld = null; look(); pushHeld = { key: 'roller', group: tool }; look(); pushHeld = null; look(); return JSON.stringify(out); })()`));
  assert.equal(r[0][0], false); assert.deepEqual(r[1], [true, true]); assert.deepEqual(r[2], [false, true]);
});
