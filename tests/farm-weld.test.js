'use strict';
// The weld in the machine shed (js/farmweld.js): the Welding Studio's own code, not a copy; its setup is given back; his places by the table are clear
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), src = read('js/farmweld.js');
const W = new Function(src.slice(src.indexOf('const FARM_WELD ='), src.indexOf('const farmWeld =')) + 'return FARM_WELD;')();
test('hood, gloves, torch and bead are the Studio\'s own functions', () => { for (const f of ['weldHoodCarry', 'weldGlovesOn', 'weldGlovesOff', 'weldGunUp', 'weldTacks', 'weldRunBead', 'weldGunDown']) assert.ok(src.includes(f + '('), f); assert.ok(!/function weld[A-Z]/.test(src)); });
test('the Studio gets its setup back, after the job, when it is cut short, and after a reload in the middle', () => { assert.match(src, /finally \{ if \(plan !== undefined\) farmWeldEnd\(plan\)/); assert.match(src, /away: null/); assert.match(read('js/welding.js'), /if \(s\.awayWas\) \{ Object\.assign\(s, s\.awayWas\)/); });
test('he stands clear of the table and the welder, the seam on the table within his reach', () => {
  const [x0, x1, z0, z1] = W.table, gap = ([x, z], [a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d));
  for (const at of [W.stand, W.gloves.at, W.hook.at, W.round]) { assert.ok(gap(at, W.table) > 0.3, String(at)); assert.ok(gap(at, [13.94, 14.38, -7.7, -6.79]) > 0.3, String(at)); }
  assert.ok(W.seam.x > x0 && W.seam.x < x1 && W.seam.z - W.seam.half > z0 && W.seam.z + W.seam.half < z1 && Math.abs(W.seam.x - W.stand[0] - 0.41) < 0.03);
});
test('gas and wire are the Studio\'s own stock, asked for as there, one weld\'s worth a time; hood and gloves are the corner\'s own', () => {
  assert.match(src, /groundworkReady\('weld_mig'[^\n]*tools: \[\], materials: WELD_CONSUMABLES\.mig\.steel/); assert.match(src, /if \(struck\) useWeldSupplies\(farmWeldPlan\(\)\)/); assert.match(src, /needs: WELD_CONSUMABLES\.mig\.steel\.map/); assert.match(src, /needs: \[\{ know: 'weld_mig' \}\]/);   // (what it lacks, js/farm2year.js farm2Lacks, BUG-661)
});
test('led away in the middle he stops: the arc, the hood and the hinge are not left behind', () => { assert.match(src, /weldRunBead\(W\.beadMs, stay\)/); assert.match(src, /throw FARM_WELD_LEFT/); });
test('the torch lies before his right arm, clear of the hinge and the gloves', () => { const z = W.stand[1] + W.gunRest.x / 1.6; assert.ok(W.gunRest.x < -0.2 && z < W.seam.z - W.seam.half - 0.05 && z > W.gloves.lie[1] + 0.15, String(z)); });
