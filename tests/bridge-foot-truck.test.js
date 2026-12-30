'use strict';

// BUG-700: the mixer in the concrete plant had a place up on the rail bridge to go to. No road by it, so it got the way of a man on foot, that knows nothing of
// its width: in between the plant's bins, and there it stood. Now over the open ground, laid for its width, to a road at one of the bridge's feet and up by that.
// Up there it has no room to turn round: on the way it faces, and round by the other foot.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  globalThis.laExpansionOn = () => true;
  KELO_ROADS.push(
    { id: 't_west', laOnly: true, w: 10.4, pts: [[100, -300], [140, -300]] },
    { id: 't_bridge', laOnly: true, elevated: true, w: 10.4, pts: [[140, -300], [200, -300], [260, -300]] },
    { id: 't_east', laOnly: true, w: 10.4, pts: [[260, -300], [280, -300], [280, -340]] });
  globalThis.up = p => p.x > 141 && p.x < 259 && Math.abs(p.z + 300) < 6; drvChainOnBridge = up; drvChainLevel = () => true;
  globalThis.asked = []; globalThis.fits = true; drvLegWide = (a, b) => { asked.push([a, b]); return fits ? [{ x: b.x, z: b.z }] : null; };
  drvEdgeRoute = () => null; drvGridRoute = () => null;
  globalThis.mixer = { half: 2.5, len: 15.3, kind: 'mixer', v: { id: 'm' } };`;
const js = r => JSON.parse(JSON.stringify(r));

test('from beside no road up onto the bridge: over the ground to a foot for its own width, then the road', () => {
  const { run } = loadBundle();
  const r = js(run(`(() => { ${SETUP} const way = drvChainRoute({ x: 230, z: -250 }, { x: 240, z: -300 }, mixer); return { way, asked, partial: currentPathPartial }; })()`));
  assert.equal(r.asked.length, 1); const foot = r.asked[0][1];
  assert.ok(!(foot.x > 141 && foot.x < 259), 'the foot is not up on it: ' + JSON.stringify(foot)); assert.ok(foot.x >= 259, 'the nearer one');
  assert.deepEqual([r.way.at(-1).x, r.way.at(-1).z], [240, -300]); assert.equal(Boolean(r.partial), false);
});
test('none for its width: said so, never the walker\'s way', () => {
  const { run } = loadBundle();
  const r = js(run(`(() => { ${SETUP} fits = false; const way = drvChainRoute({ x: 230, z: -250 }, { x: 240, z: -300 }, mixer); return { way, partial: currentPathPartial, shut: Boolean(drvState.blockedFor) }; })()`));
  assert.equal(r.partial, true); assert.equal(r.shut, true); assert.deepEqual(r.way, [{ x: 230, z: -250 }]);
});
test('up there it drives on the way it faces: a car turns round, a truck goes down by the other foot', () => {
  const { run } = loadBundle();
  const r = js(run(`(() => { ${SETUP} const go = (h, me) => { state.botRotY = h; return (drvChainRoute({ x: 210, z: -300 }, { x: 230, z: -250 }, me) || []).map(q => q.x); };
    return { east: go(Math.PI / 2, mixer), west: go(-Math.PI / 2, mixer), car: go(-Math.PI / 2, { ...mixer, len: 6, kind: 'pickup' }) }; })()`));
  assert.ok(Math.max(...r.east) >= 260, JSON.stringify(r)); assert.ok(r.west.some(x => x <= 140) && !r.west.some(x => x > 231), JSON.stringify(r)); assert.ok(Math.max(...r.car) >= 260, JSON.stringify(r));
});
