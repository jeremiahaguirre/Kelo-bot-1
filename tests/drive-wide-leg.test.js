'use strict';
// js/driving.js drvWideLeg (BUG-354): off the planner's grid a vehicle's way keeps its half width and the room its tail takes off a wall's
// corner; the walking planner's way touched it, and the bulldozer stood at the Workshop's north corner for good.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
const leg = (walls, me = { half: 2.4, len: 8.8, v: { id: 'd' } }) => JSON.parse(run(`(() => { drvOtherVehicles = () => []; worldObstacles = ${JSON.stringify(walls)}; const from = { x: 200, z: -100 }, to = { x: 260, z: -100 };
  const way = drvWideLeg(from, to, ${JSON.stringify(me)}); let least = 99, a = from;
  for (const q of way || []) { for (let k = 0; k <= 200; k++) for (const o of worldObstacles) least = Math.min(least, obstacleProbe(o, a.x + (q.x - a.x) * k / 200, a.z + (q.z - a.z) * k / 200).d); a = q; }
  return JSON.stringify({ way, least, partial: currentPathPartial, kept: worldObstacles.length }); })()`));

describe('a leg off the grid for a machine', () => {
  it('goes round a wall with its half width and its tail to spare', () => {
    const r = leg([{ x: 230, z: -100, hw: 0.3, hd: 10 }]);
    assert.ok(r.way && r.way.length > 1 && !r.partial && r.kept === 1, JSON.stringify(r));
    assert.ok(r.least > 2.4 + 2.4, 'least room ' + r.least);
  });
  it('through a gap with no room for its tail it still keeps its half width', () => {
    const r = leg([{ x: 230, z: -153, hw: 0.3, hd: 50 }, { x: 230, z: -47, hw: 0.3, hd: 50 }].map((o, i) => ({ ...o, hd: 49.6 })).concat([]));
    assert.ok(r.way && r.least > 2.4, JSON.stringify(r));
  });
  it('and it takes the gap, not a way with room for its tail far round the walls', () => {
    const len = w => w.reduce((d, q, i) => d + Math.hypot(q.x - (i ? w[i - 1].x : 200), q.z - (i ? w[i - 1].z : -100)), 0), wall = far => [{ x: 230, z: -110 - far / 2, hw: 0.3, hd: far / 2 }, { x: 230, z: -53.2, hw: 0.3, hd: 50 }];
    const r = leg(wall(100)); assert.ok(r.way && len(r.way) < 80 && r.least > 2.4, len(r.way) + ' ' + JSON.stringify(r));
  });
  it('a wall close beside where it stands does not shut it in', () => {
    const r = leg([{ x: 200, z: -102, hw: 6, hd: 0.3 }]);
    assert.ok(r.way, JSON.stringify(r));
  });
});
describe('steep ground on the way (a farm on its raised level, a ditch round it)', () => {
  const at = bank => JSON.parse(run(`(() => { drvOtherVehicles = () => []; worldObstacles = []; drvOffGridGrade = (x, z) => ${bank}; const o = [];
    for (let i = 25; i < 32; i++) for (let j = -14; j < -10; j++) for (const q of drvSteepRounds(i, j)) o.push([q.x, q.z]); return JSON.stringify(o); })()`));
  it('is told as rounds, a unit apart, off the grid only', () => {
    const r = at('x > 230 && x < 232');
    assert.ok(r.length > 50 && r.every(([x]) => x > 230 && x < 232), JSON.stringify(r.slice(0, 5)));
    assert.equal(at('false').length, 0);
  });
});
