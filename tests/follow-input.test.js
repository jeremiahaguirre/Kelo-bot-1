'use strict';
// Follow stays Follow (Jeremiah's video, 2026-12-28): a view that was asked for wins over a stuck key, button or stick
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadBundle } = require('./bundle-sandbox');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

test('letting go empties every held input, and the pad is told', () => {
  const { run } = loadBundle();
  run("exploreCam.keys = { KeyD: true }; exploreCam.held = { right: true }; exploreCam.stick.id = 3; exploreCam.stick.x = 1");
  const n = run('exploreCam.letGo');
  assert.equal(run('exploreHeldInputAny()'), true);
  run('exploreLetGo()');
  assert.equal(run('exploreHeldInputAny()'), false);
  assert.equal(run('exploreCam.stick.id'), null);
  assert.equal(run('exploreCam.letGo'), n + 1);
});

test('every way to ask for a view lets go first', () => {
  const ex = src('explore.js');
  assert.match(ex, /function exploreFlyTo\(dest\) \{\s*if \(!exploreCam\.ready\) return;\s*exploreLetGo\(\);/);
  assert.match(ex, /else \{ exploreLetGo\(\); exploreTakeOver\('pan'\); exploreSetMode\('explore'\); \}/);
  assert.match(src('eyecam.js'), /function eyeCamStart\(\) \{[^}]*exploreLetGo/);
  assert.match(src('followcam.js'), /exploreLetGo\(\);\s*exploreCam\.fly = null;/);
  assert.match(ex, /if \(e\.repeat && !exploreCam\.keys\[e\.code\]\) return;/, 'a key still down does not start again by itself');
});
