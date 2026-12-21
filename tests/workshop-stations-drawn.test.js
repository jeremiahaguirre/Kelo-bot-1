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

// Jeremiah's real sizes (coordinator 2026-12-16): the audit measured the bench top at 0.50 m and the welding table at
// 0.575 m; a real work bench and fabrication table are about 0.9 m (34-36 in). Both tops are 0.9 m (1.44 units).
test('the bench and the welding table tops are 0.9 m, and what sits on them goes by those tops', () => {
  const top = (f, re) => +src(f).match(re)[1];
  assert.strictEqual(top('js/workbench.js', /const WORK_BENCH = \{[^}]*top: ([\d.]+)/), 1.44);
  assert.strictEqual(top('js/workshop.js', /const WELD_TABLE_TOP = \{[^}]*y: ([\d.]+)/), 1.44);
  const studio = src('js/weldstudio.js');
  assert.match(studio, /box\(2\.4, 0\.05, 1\.4, steel, 0, T - 0\.025, 0\)/, 'the table top plate at T');
  assert.doesNotMatch(src('js/workshop.js'), /0\.95, st\.local\.z/, 'the welded piece goes by the top, not a fixed 0.95');
  // (a shop job's product is set on the table by weldPieceOnTable, which goes by the top too)
  assert.match(src('js/shopmaker.js'), /weldPieceOnTable\(/);
  assert.match(src('js/workshop.js'), /getAnalyticalGroundHeight\(bx, bz\) \+ WELD_TABLE_TOP\.y/);
});
