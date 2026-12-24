'use strict';
// No room to turn into a passage: it counts as shut and the way is planned round it, twice at most (the bike to (-10, 6), every landmark built)
const { it } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
it('a way it cannot turn into is planned round, twice, then it gives up as before', () => {
  const r = JSON.parse(run(`JSON.stringify((() => { const was = [state.riding, currentPath, currentPathKey]; state.riding = 'bike'; drvState.rounds = null; drvState.stuck = null;
    const out = [], ask = () => { currentPath = [{ x: 4.8, z: -6.6 }, { x: 4.8, z: 1 }]; currentPathKey = 'k'; out.push([drvWayRound({ x: 5.8, z: -6.6 }), currentPathKey, drvStuckSpots().map(q => [+q.x.toFixed(1), +q.z.toFixed(1)])]); };
    ask(); ask(); ask(); currentPath = [{ x: 5, z: -6.6 }]; drvState.rounds = null; const near = drvWayRound({ x: 5.8, z: -6.6 });
    drvState.rounds = null; drvState.stuck = null; [state.riding, currentPath, currentPathKey] = was; return { out, near }; })())`));
  assert.deepEqual(r.out[0], [true, '', [[4.8, -2.6]]], 'inside the passage, and a new way is asked for');
  assert.equal(r.out[1][0], true); assert.equal(r.out[2][0], false, 'the third time it gives up'); assert.equal(r.out[2][1], 'k');
  assert.equal(r.near, false, 'its place right before it: nothing to go round');
});
it('on a bike or a scooter there is no way round: he gets off and walks on (BUG-457)', () => {
  const r = JSON.parse(run(`JSON.stringify((() => { const was = [state.riding, currentPath, drvRiding]; state.riding = 'q'; const out = {};
    for (const kind of ['bike', 'scooter', 'pickup']) { drvRiding = () => ({ kind }); drvState.rounds = null; drvState.stuck = null; currentPath = [{ x: 4.8, z: -6.6 }, { x: 4.8, z: 1 }]; out[kind] = drvWayRound({ x: 5.8, z: -6.6 }); }
    drvState.rounds = null; drvState.stuck = null; [state.riding, currentPath, drvRiding] = was; return out; })())`));
  assert.deepEqual(r, { bike: false, scooter: false, pickup: true });
});
