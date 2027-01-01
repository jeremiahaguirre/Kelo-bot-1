'use strict';
// js/companions.js pickFetchLandingSpot: the ball bounces and rolls on past where he aims. The first throw of every game rolled in beside something by the house,
// the dog ran round it for 25 s, gave up, and he fetched the ball himself: 61 s for 35
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
// (things: what stands there; where the ball lies after each of the three throws, and the room round it)
const throws = things => JSON.parse(run(`(() => { companionNoGo = () => ''; companionLakeMaxZ = () => 1e9; companionInWater = () => false; companionGroundY = () => 0; companionBallHouseHit = () => false;
  worldObstacles = [${things}]; if (typeof obstacleVersion !== 'undefined') obstacleVersion++; state.botPos = { x: 0, z: 0 }; const out = [];
  for (let n = 0; n < 3; n++) { const land = pickFetchLandingSpot({ x: 0, z: 0 }, n); if (!land) { out.push(null); continue; }
    const b = { x: 0, y: 2.6, z: 0, state: 'flight', roll: 0 }; companionThrowVelocity(b, land, b); for (let i = 0; i < 900 && b.state !== 'rest'; i++) companionBallStep(b, 1 / 60, {});
    out.push({ x: b.x, z: b.z, state: b.state, far: Math.hypot(b.x - land.x, b.z - land.z), room: companionMinObstacleDist(b.x, b.z, null), aim: Math.hypot(land.x, land.z) }); }
  return JSON.stringify(out); })()`));
it('on open ground every throw rolls on and lies still, each another way', () => { const r = throws(''); assert.ok(r.every(q => q.state === 'rest' && q.far > 2 && q.aim >= 5 && q.aim <= 13), JSON.stringify(r)); assert.ok(Math.hypot(r[0].x - r[1].x, r[0].z - r[1].z) > 4); });
it('not where it would roll in beside something the dog cannot get round', () => {
  const free = throws('')[0], k = 0.45, r = throws(`obstacleBox(${free.x - 0.9}, ${free.z}, 0.41, 0.96), obstacleBox(${free.x + 0.9 + k}, ${free.z}, 0.41, 0.96)`);
  assert.ok(r.every(q => q && q.state === 'rest' && q.room > 0.9), JSON.stringify(r));
});
it('with no such spot he throws all the same', () => { const posts = []; for (let x = -24; x <= 24; x += 2.4) for (let z = -24; z <= 24; z += 2.4) if (Math.hypot(x, z) > 9) posts.push(`{ x: ${x}, z: ${z}, r: 0.3 }`); const r = throws(posts.join()); assert.ok(r.some(Boolean), JSON.stringify(r)); });
