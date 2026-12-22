'use strict';

// BUG-129: the edges of a building's window openings showed through the lining of the room as dark hairlines. The
// models of the buildings he goes into are set back by their own slope (js/buildingmodels.js).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const run = loadBundle().run;

describe('Walls behind a lining', { skip: !run('typeof buildingModelSetBack === "function"') && 'the bundle did not load' }, () => {
  it('a solid wall is set back by its slope only, a see-through one and one with an offset of its own are left alone', () => {
    const r = run(`(() => { const wall = { opacity: 1 }, front = { transparent: true, opacity: 1 }, glass = { transparent: true, opacity: 0.36 }, sign = { opacity: 1, polygonOffset: true, polygonOffsetFactor: -2 };
      buildingModelSetBack([wall, front, null]); buildingModelSetBack(glass); buildingModelSetBack(sign);
      return JSON.stringify([wall, front, glass, sign]); })()`);
    const [wall, front, glass, sign] = JSON.parse(r);
    for (const m of [wall, front]) assert.deepEqual([m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits], [true, 1, 0]);
    assert.equal(glass.polygonOffset, undefined);
    assert.equal(sign.polygonOffsetFactor, -2);
  });
});
