// LA: what he buys goes over his shoulder into the pack on his back; what he eats there has its bites in the model, and the end of it goes to his mouth
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), src = read('js/bites.js');
const EAT_OUT = new Function(src.slice(src.indexOf('const EAT_OUT'), src.indexOf('const eatOutOf')) + 'return EAT_OUT;')();
const nodes = file => { const b = fs.readFileSync(path.join(root, 'assets/models', file)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))); return j.nodes.map(n => n.name); };
test('every food he buys at a stall is whole and has five bites in its file; one on a dish has the dish and a piece for his fingers', () => {
  for (const F of EAT_OUT) { const N = nodes(F.file); for (let i = 0; i < 6; i++) assert.ok(N.includes('bite' + i), F.file + ' bite' + i); if (F.dish) assert.ok(N.includes('dish') && N.includes('piece'), F.file); else assert.ok(F.fist, F.file); if (F.tips) { assert.equal(F.tips.length, 6); for (let i = 1; i < 6; i++) assert.ok(F.tips[i] < F.tips[i - 1], F.file + ': shorter with every bite'); } }
});
test('each food of the stalls and trucks finds its own model', () => {
  const of = n => (EAT_OUT.find(q => q.re.test(n)) || {}).file || '';
  for (const [n, f] of [['Fish tacos', 'taco'], ['funnel cake', 'funnel'], ['Garden salad', 'salad'], ['corn dog', 'corn-dog'], ['Salted pretzel', 'pretzel'], ['Strawberry crepe', 'crepe'], ['strawberry waffle cone', 'cone-strawberry']]) assert.match(of(n), new RegExp(f), n);
  for (const n of ['mint chip cup', 'root beer float', 'Fresh lemonade']) assert.equal(of(n), '', n);
});
test('the way into his pack: past his shoulder, over it, and down behind him, defined all along', () => {
  const h = read('js/kelo-handoff.js'), V = class { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } };
  const at = new Function('THREE', h.slice(h.indexOf('const KELO_PACK'), h.indexOf('function keloHandoffPack(obj)')) + h.slice(h.indexOf('function keloHandoffPackAt'), h.indexOf('function keloHandoffPackFrame')) + 'return keloHandoffPackAt;')({ Vector3: V });
  const P = { p0: new V(0, 1.6, 0.6) }; let last = null, top = 0;
  for (let k = 0; k <= 1.0001; k += 0.02) { const p = at(P, Math.min(1, k), new V()); assert.ok([p.x, p.y, p.z].every(Number.isFinite), 'k ' + k); if (last) assert.ok(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < 0.2, 'no jump at ' + k); last = p; top = Math.max(top, p.y); }
  assert.ok(top > 2.4, 'over his shoulder'); assert.ok(last.z < -0.3 && last.y < 2.1, 'and in behind him');
});
test('what he bought is put into his pack at the door, never shrunk away in his hands; the held-things check reads the game without eval', () => {
  assert.match(read('js/lashops.js'), /setCarriedObject\(null, 0, \{ pack: true \}\); await keloHandoffSettled\(\); \}   \/\/ \(into the pack/);
  for (const f of ['held-page.js', 'hands-page.js', 'grip-page.js']) assert.doesNotMatch(read('scripts/' + f), /\(0, eval\)/, f);
});
test('what he puts away that was neither in his hands nor lying there comes out of his pack the same way back', () => {
  const h = read('js/kelo-handoff.js'), f = h.slice(h.indexOf('function keloHandoffOutFrame'), h.indexOf('// Where the thing is on that way at k'));
  assert.match(f, /keloHandoffPackAt\(O, e, O\.at\)/); assert.match(f, /obj\.scale\.copy\(O\.s0\); H\.out = null/, 'at its own size at the end');
  assert.match(h, /return Boolean\(H\.up \|\| H\.down \|\| H\.pack \|\| H\.out\);/, 'he stands still for it');
  assert.match(read('js/storehouse.js'), /inHand: true, fromPack: true/);
});
test('the hats and bow ties on the costume shelves stay things of their own, so that he has one in his hands', () => { assert.match(read('js/lastudio.js'), /h\.name = 'la-costume-' \+ w\.kind; h\.userData\.laKeep = true;.* h\.add\(m\);/); });
