'use strict';
// After rain what soaks the water up is dark, not a mirror; only puddles and smooth things are (js/matterstate.js, BUG-732)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), src = read('matterstate.js');
it('soaked asphalt, earth and brick stay rough; paint, metal and polished floors turn smooth', () => {
  const M = new Function('return ' + src.match(/const MATTER = (\{.*?\});/)[1])();
  assert.match(src, /roughnessFactor \* \( 1\.0 - mix\( \$\{f\(MATTER\.shine\)\}, \$\{f\(MATTER\.soaked\)\}, kSoaks \) \* kWet \)/);
  const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wet = (r, metal = 0) => { const k = step(0.42, 0.85, r) * (1 - metal); return r * (1 - (MATTER.shine + (M.soaked - M.shine) * k)); }, MATTER = M;
  for (const r of [0.86, 0.92, 1]) assert.ok(wet(r) > 0.65, `${r} -> ${wet(r)}`);
  for (const [r, m] of [[0.3, 0], [0.45, 0], [0.9, 1]]) assert.ok(wet(r, m) < r * 0.5, `${r} ${m}`);
});
it('nobody wets a street twice: LA, the home roads and the ground leave it to the shaders', () => {
  assert.match(read('lalook.js'), /own = typeof matterWets === 'function' && matterWets\(\)/); assert.match(read('lalook.js'), /const q = own \? 0 : wet;/);
  assert.match(read('realism.js'), /wetHere = raining && !\(typeof matterWets/);
  const w = Object.values(new Function('return ' + read('lalook.js').match(/const LA_LOOK_WET = (\{.*?\});/)[1])()); assert.ok(w.every(q => q[0] >= 0.7), 'nor is Low a mirror');
});
it('every puddle has an outline of its own', () => { for (const f of ['weather.js', 'lalook.js', 'realism.js']) assert.match(read(f), /puddleOutline\((mat|pudMat)\);/, f); });
