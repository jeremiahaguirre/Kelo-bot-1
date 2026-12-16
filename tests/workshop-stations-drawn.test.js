'use strict';
// The welding studio and the work bench stand in the Workshop's north wing (WORKSHOP_STATIONS.weld/.bench). The
// Workshop clears valley scenery that stood inside its footprint (js/workshopbuilding.js wsClearSceneryInside:
// any small object in the scene there), and it took both away: neither was drawn in the game (seen live
// 2026-12-16: weldStudio.group and workBenchGroup had no parent). Both are marked as the Workshop's own.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('the scenery clear-out leaves the Workshop\'s own things, and the weld studio and the bench are marked so', () => {
  const ws = src('js/workshopbuilding.js');
  const fn = ws.match(/function wsClearSceneryInside\(\) \{[\s\S]*?\n    \}\n/)[0];
  assert.match(fn, /o\.userData\.isWorkshop\) return;/, 'skips the Workshop\'s own objects');
  assert.match(src('js/weldstudio.js'), /if \(inWorkshop\) g\.userData\.isWorkshop = true;/);
  assert.match(src('js/workbench.js'), /if \(typeof WORKSHOP_PAD_Y === 'number'\) g\.userData\.isWorkshop = true;/);
});
