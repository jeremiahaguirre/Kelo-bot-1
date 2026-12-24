'use strict';
// scripts/perf-lib.cjs levelOf: a script asked for a graphics level the game doesn't know (LEVEL=low) stops, instead of measuring balanced (BUG-437)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { levelOf, LEVELS, boot } = require('../scripts/perf-lib.cjs'), { run } = require('./bundle-sandbox').loadBundle();
it('the names are the game\'s own, any other is refused', async () => {
  assert.deepEqual(Object.keys(LEVELS).sort(), JSON.parse(run('JSON.stringify(Object.keys(GRAPHICS_LEVELS))')).sort());
  for (const l of [...Object.keys(LEVELS), undefined]) assert.equal(levelOf(l), l);
  for (const l of ['low', 'medium', 'High', '', 'toString']) assert.throws(() => levelOf(l), /no graphics level/);
  await assert.rejects(boot(null, { level: 'low' }), /no graphics level/);
});
it('every script that sets the level itself asks too', () => {
  const dir = path.join(__dirname, '../scripts');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.cjs'))) { const t = fs.readFileSync(path.join(dir, f), 'utf8'); if (/setItem\('kelo-graphics', (?!')/.test(t)) assert.match(t, /levelOf\(/, f); }
});
