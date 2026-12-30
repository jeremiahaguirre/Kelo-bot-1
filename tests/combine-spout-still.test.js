'use strict';
// js/roadworks.js turns the paver's auger while it drives; the combine's unloading spout goes by the same name and stays folded.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const fs = require('node:fs'), path = require('node:path');

it('the paver\'s auger turns while it drives, the combine\'s spout does not', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/roadworks.js'), 'utf8'), a = src.indexOf("if (typeof keloEveryFrame === 'function') keloEveryFrame(now => {\n  if (!state.riding"), body = src.slice(src.indexOf('now => {', a), src.indexOf('\n});', a) + 2);
  assert.ok(a > 0); const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { const f = ${body}, out = [], part = () => ({ rotation: { y: 0 }, position: { y: 0 }, userData: {} });
    for (const u of [{ auger: part(), screed: part() }, { auger: part() }]) { const m = { position: { x: 0, y: 0, z: 0 }, userData: u }; vehicleMeshes.q = m; state.riding = 'q'; for (let i = 0; i < 30; i++) { m.position.x += 0.1; f(1000 + i * 33); } out.push(u.auger.rotation.y); }
    return JSON.stringify(out); })()`));
  assert.ok(r[0] > 3, 'the paver\'s: ' + r[0]); assert.equal(r[1], 0);
});
