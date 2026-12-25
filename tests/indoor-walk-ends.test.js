'use strict';
// BUG-526: at the welder he was to go 11 cm nearer to his gloves, facing his work, and the welder itself stopped him. A mark left from
// the walk before ("he is turning on the spot") counted as getting on, so the step waited for ever: on live from 0.94 h to 7 h.
// The real walk (js/basements.js) and the real watch over it (js/solid.js), with something in the way that lets him no further.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
const THREE = require('../node_modules/three');

function walk({ goal, stop, facing = false, left = false, turned = true, watch = true, more = '' }) {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/basements.js', 'js/solid.js'], { THREE });
  runInCtx(c, `var T = 0, NOW = 0; performance.now = () => NOW; keloGroup = new THREE.Group(); dampTo = (a, b) => b; renderAllUI = () => {};
    keloAnim = { yaw: ${turned ? 0 : Math.PI}, lastT: 0, mode: 'idle' }; keloWeldTorchGroup = null; keloDrillToolGroup = null;
    Object.assign(indoorTrip, { active: true, site: null, pos: { x: 0, y: 0, z: 0 }, rotY: 0, pivot: ${left}, pivotS: ${left ? 0.03 : 0} });
    solidWayFrame = () => false; solidAsideSteps = function* () { return null; };
    var END = null; tripWalk([{ x: 0, y: 0, z: ${goal} }]).then(() => { END = 'there'; }, e => { END = e.solid ? 'given up' : String(e); });
    ${left ? `indoorTrip.pivot = true; indoorTrip.pivotS = 0.03;` : ''}
    ${facing ? 'indoorTrip.faceFn = () => Math.PI;' : ''} ${more}
    function run(s) { for (let i = 0; i < s * 30 && indoorTrip.path; i++) { T += 1 / 30; NOW += 1000 / 30; keloAnim.lastT = T; updateIndoorTrip(T); const p = indoorTrip.pos, hit = p.z > ${stop}; if (hit) p.z = ${stop}; if (${watch} && indoorTrip.path) solidTripWatch(indoorTrip, hit ? { o: { name: 'welder' } } : null); } return T; }`);
  const s = runInCtx(c, 'run(400)');
  return new Promise(r => setImmediate(() => r({ s, end: runInCtx(c, 'END'), z: runInCtx(c, 'indoorTrip.pos.z') })));
}

describe('no walk of a trip waits for ever', () => {
  it('a step he takes facing his work ends at the thing that stops him, whatever mark the walk before left', async () => {
    const r = await walk({ goal: 0.11, stop: 0, facing: true, left: true });
    assert.equal(r.end, 'there'); assert.ok(r.s < 2, `${r.s.toFixed(1)} s`);
  });
  it('further off he gives it up after a while, and the job is told', async () => {
    const r = await walk({ goal: 3, stop: 1, facing: true, left: true });
    assert.equal(r.end, 'given up'); assert.ok(r.s < 20, `${r.s.toFixed(1)} s`);
  });
  it('one who never gets round to his way does not count as getting on for longer than a turn takes', async () => {
    const r = await walk({ goal: 3, stop: 0, turned: false });
    assert.equal(r.end, 'given up'); assert.ok(r.s < 30, `${r.s.toFixed(1)} s`);
  });
  it('and if nothing else ends it, its longest time does', async () => {
    const far = await walk({ goal: 3, stop: 1, watch: false }), near = await walk({ goal: 1.3, stop: 1, watch: false });
    assert.equal(far.end, 'given up'); assert.equal(near.end, 'there');
    assert.ok(far.s > 85 && far.s < 95, `${far.s.toFixed(1)} s`);
  });
  it('a free way he walks to its end', async () => {
    const r = await walk({ goal: 3, stop: 9 });
    assert.equal(r.end, 'there'); assert.ok(Math.abs(r.z - 3) < 0.01); assert.ok(r.s < 5, `${r.s.toFixed(1)} s`);
  });
});
