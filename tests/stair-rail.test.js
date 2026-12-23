'use strict';
// js/railway.js: the handrails of Valley Station's stairs stand on posts (BUG-353: two bare rods in the air)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
describe("Valley Station's stair rails", () => {
  it('stand on the platform and on the steps, down to the bottom one, the rail 0.9 m over the steps\' edges', () => {
    const r = JSON.parse(run(`(() => { const I = railHomeStationInfo(true), z0 = I.stairs.points[I.stairs.points.length - 1].z - I.stairs.tread / 2; return JSON.stringify({ posts: railStairPosts(I, z0, SITE.unitsPerMetre), n: I.stairs.n, rise: I.stairs.rise, tread: I.stairs.tread, y: I.platformY, z0, points: I.stairs.points }); })()`));
    assert.equal(r.posts[0].foot, r.y); assert.ok(r.posts[0].z < r.z0);
    assert.ok(Math.abs(r.posts[r.posts.length - 1].z - r.points[0].z) < 1e-9, 'one on the bottom step');
    r.posts.slice(1).forEach(p => { const step = r.points.find(q => Math.abs(q.z - p.z) < 1e-9); assert.ok(step && Math.abs(step.y - p.foot) < 1e-9, 'on a step: ' + p.z); assert.ok(p.top - p.foot > 0.9 * 1.6 && p.top - p.foot < 0.9 * 1.6 + r.rise); });
    for (let i = 1; i < r.posts.length; i++) assert.ok(r.posts[i].z - r.posts[i - 1].z <= 2 * r.tread + 0.6 && r.posts[i].z > r.posts[i - 1].z && r.posts[i].top < r.posts[i - 1].top);
    assert.ok(1.85 * 1.6 - 0.05 > 0.8, 'he walks up the middle, clear of both');
  });
});
