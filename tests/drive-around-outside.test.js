'use strict';
// js/driving.js drvAroundOutside: with no way on the grid he goes out over its edge by one road and in again by another. The grader, the wrecker, the
// bulldozer and the low-loader do not fit between the Workshop and its north building, the only way on the grid to West Road.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
// (the grid in two halves with a wall between: a leg is there only where both ends lie on the same side of it; outside: straight, or what `over` says)
const ask = (from, to, o = {}) => JSON.parse(run(`(() => { const wall = z => z > -60, asked = [];
  drvEdgeGates = () => [{ x: PATH_MIN_X + 1.2, z: -122 }, { x: PATH_MIN_X + 1.2, z: -9 }, { x: PATH_MAX_X - 1.2, z: -106 }];
  drvGridRoute = (a, b) => { asked.push([a.x, a.z, b.x, b.z, Boolean(drvState.blockedFor)]); currentPathPartial = wall(a.z) !== wall(b.z); return [{ x: b.x, z: b.z }]; };
  drvOffGridPath = (base, a, b) => ${o.over || '[{ x: b.x, z: b.z }]'};
  drvEdgeRoute = () => null;
  drvState.blockedFor = { x: 1, z: 1, at: 5 }; state.speechBubble = 'before'; currentPathPartial = true; drvAhead.on = true; drvOtherVehicles = () => []; worldObstacles = [];
  const way = drvAroundOutside(${JSON.stringify(from)}, ${JSON.stringify(to)}, { v: { id: 'g' }, kind: '${o.kind || 'grader'}', half: 2.8, len: 16 });
  return JSON.stringify({ way, asked, partial: currentPathPartial, said: state.speechBubble, kept: Boolean(drvState.blockedFor) }); })()`));

describe('round outside when the grid has no way', () => {
  const pass = { x: 66, z: -100 }, west = { x: -38, z: -25 };
  it('out by the road on this side of the wall, in by the one on the other', () => {
    const r = ask(pass, west); assert.equal(r.partial, false); const z = r.way.map(q => Math.round(q.z));
    assert.deepEqual(z, [-122, -122, -9, -9, -25]); assert.equal(r.said, 'before');
    assert.ok(r.asked.every(q => q[4] === false), 'a leg from another side is not refused for the one just found shut');
  });
  it('and back, from out there, and to out there', () => {
    assert.equal(ask(west, pass).way.pop().z, -100);
    const a = ask({ x: -90, z: -100 }, west).way; assert.deepEqual(a.map(q => Math.round(q.z)), [-9, -9, -25]);
    const b = ask(pass, { x: -90, z: -14 }).way; assert.equal(b[b.length - 1].x, -90);
  });
  it('out in the west, in again, and out in the east; and that way back', () => {
    const farm = { x: 330, z: -90 }, a = ask(west, farm, { edge: true }).way; assert.ok(a, 'home to the farm'); assert.equal(a[a.length - 1].x, 330);
    assert.ok(a.some(q => q.x < -61 && Math.round(q.z) === -122) && a.some(q => q.x > 85 && Math.round(q.z) === -106), JSON.stringify(a));
    const b = ask(farm, west, { edge: true }).way; assert.ok(b && b[b.length - 1].x === -38, JSON.stringify(b));
  });
  it('never straight over the grid between two roads, and as it was where there is none', () => {
    const r = ask(pass, west, { over: '[{ x: 0, z: -60 }, { x: b.x, z: b.z }]' }); assert.equal(r.way, null); assert.equal(r.partial, true); assert.equal(r.kept, true);
  });
  it('on the move it keeps to the one it is on and looks for none; not with something in it', () => {
    ask(pass, west);
    const kept = (at, ob = '') => JSON.parse(run(`(() => { drvAhead.on = false; drvGridRoute = () => { throw new Error('a search in one frame'); }; worldObstacles = [${ob}]; currentPathPartial = true; const w = drvAroundOutside(${JSON.stringify(at)}, ${JSON.stringify(west)}, { v: { id: 'g' }, kind: 'grader', half: 2.8, len: 16 }); return JSON.stringify({ w, p: currentPathPartial }); })()`));
    const a = kept({ x: -66, z: -70 }); assert.ok(a.w && a.p === false && Math.round(a.w[0].z) === -9 && a.w[a.w.length - 1].x === west.x, JSON.stringify(a));
    assert.equal(kept({ x: 20, z: -60 }).w, null, 'far off it'); assert.equal(kept({ x: -66, z: -70 }, 'obstacleBox(-66, -40, 3, 3)').w, null, 'shut since');
  });
  it('not for a bicycle, that crosses the open ground', () => assert.equal(ask(pass, west, { kind: 'bike' }).way, null));
});
it('found shut a moment ago from here: from another side it is looked for all the same', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/driving.js'), 'utf8'); assert.match(src, /B\.from && Math\.hypot\(B\.from\.x - from\.x/);
});
