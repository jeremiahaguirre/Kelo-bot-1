'use strict';

// Jeremiah (2026-12-14): "Remove all trees from in front of the workshop". The valley's seeded trees as main
// places them (ids and positions, recorded live from main 1c3c627): the ones in front of the hangar and the
// Workshop and on the vehicle yard's lot are not built; every other keeps its id and place (js/scene.js
// buildValleyScenery3D leaves them out but still takes their draws, their ids and their spacing).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');

const MAIN = [['tree-o9', -57.2, 2.7], ['tree-o2', -54.2, 2], ['tree-o16', -53.3, -1.5], ['tree-o0', -51, 4.8], ['tree-o1', -46.6, 3], ['tree-o20', -42.9, 5.8],
  ['tree-o21', -41.4, 2.3], ['tree-o4', -39.5, 6.5], ['tree-o12', -36.5, 1.3], ['tree-o15', -36.2, 6.4], ['tree-1', -28.8, 5.9], ['tree-0', -27.1, 3.7],
  ['tree-2', -10.7, -2.2], ['tree-3', 15.7, -11], ['tree-o19', 36.1, -4.3], ['tree-o10', 37.6, -2.5], ['tree-o7', 38.1, 1.5], ['tree-o17', 39.9, -1.5], ['tree-o3', 43.3, 1.5]];
const CLEARED = ['tree-2', 'tree-3', 'tree-o19', 'tree-o10', 'tree-o7', 'tree-o17', 'tree-o3'];

describe('no trees in front of the Workshop', () => {
  it('the zone holds exactly the trees in front of the hangar and the Workshop and on the yard lot, for a real-size crown', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify(${JSON.stringify(MAIN)}.map(([id, x, z]) => [id, inWorkshopTreeClear(x, z)]))`));
    const inZone = r.filter(([, c]) => c).map(([id]) => id).sort();
    assert.deepEqual(inZone, CLEARED.slice().sort());
    const crown = JSON.parse(run('JSON.stringify(WORKSHOP_TREE_CLEAR.crown)'));
    assert.ok(crown >= 6.4, 'an 8 m crown, 6.4 units out from its trunk');
  });

  it('a tree left out still takes its draw, its id and its spacing, so the others keep theirs', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'scene.js'), 'utf8');
    assert.match(src, /if \(inWorkshopTreeClear\(x, z\) && !valleyTreeHosted\('tree-' \+ placed\)\) \{ treeRng\(\); ghosts\.push\(\{ x, z, r: 0\.75 \}\); placed\+\+; continue; \}/);
    assert.match(src, /if \(inWorkshopTreeClear\(x, z\) && !valleyTreeHosted\('tree-o' \+ outer\)\) \{ outerRng\(\); ghosts\.push\(\{ x, z, r: 0\.75 \}\); outer\+\+; continue; \}/);
    assert.match(src, /const clearOf = \(x, z, r\) => !ghosts\.some/);
  });

  it('a tree his save has built in (a treehouse, a build sited at it) stays; without one it is cleared', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.projects = [{ id: 'p1', key: 'treehouse', status: 'built', treeId: 'tree-o7' }];
      state.buildProjects = [{ id: 'b1', site: { treeId: 'tree-3' } }];
      const kept = [valleyTreeHosted('tree-o7'), valleyTreeHosted('tree-3')];
      state.projects = []; state.buildProjects = [];
      return JSON.stringify({ kept, none: valleyTreeHosted('tree-o7') });
    })()`));
    assert.deepEqual(r.kept, [true, true]);
    assert.equal(r.none, false);
  });
});
