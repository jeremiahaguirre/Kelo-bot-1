// The train's lamp home from LA was "shining too much" (Jeremiah, 2026-12-30): a calm even light, nothing burnt, nothing black
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'latrain.js'), 'utf8');
const num = n => Number(src.match(new RegExp(n + ' = ([\\d.]+)'))[1]);
test('one light stands for a row of lamps: weak, and it hardly falls off', () => {
  assert.ok(num('LA_TRAIN_LAMP') <= 2.5 && num('LA_TRAIN_LAMP') >= 1.5);
  assert.ok(num('LA_TRAIN_FALL') <= 0.3);
  assert.match(src, /new THREE\.PointLight\(0x[0-9a-f]+, LA_TRAIN_LAMP, 14, LA_TRAIN_FALL\)/);
});
test('what looks away from it is not black: every inside surface gives some light back, none glows', () => {
  const F = JSON.parse(src.match(/LA_TRAIN_FILL = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":'));
  for (const n of ['wall', 'ceiling', 'floor', 'seat', 'seatTrim', 'pole']) assert.ok(F[n] >= 0.1 && F[n] <= 0.45, n);
  assert.match(src, /for \(const n in LA_TRAIN_FILL\) \{.*emissive\.copy\(m\.color\)/);
});
