// js/latrip.js laHomeLine: where on the home line the train stops, found by going along it in strides; the measure is every half unit looked at, as it was before
// js/lamap.js laPicturesAhead: LA's pictures are asked for two a frame, each once, and no more once they are let go
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), cut = (src, name) => { const a = src.indexOf('function ' + name + '('), b = src.indexOf('\n    }', a); assert.ok(a >= 0 && b > a, name); return src.slice(a, b + 6); };
test('the stop on the home line is the one every half unit would find', () => {
  const asked = { n: 0 }, ctx = vm.createContext({ LA_CAR: { len: 20, gap: 1 }, asked, Math }); vm.runInContext([cut(read('latrain.js'), 'laMakePath'), cut(read('latrain.js'), 'laPathAt'), cut(read('latrip.js'), 'laHomeLine')].join('\n') + ';const at0 = laPathAt; laPathAt = (...a) => { asked.n++; return at0(...a); }', ctx);
  let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; let slow = 0;
  for (let k = 0; k < 400; k++) {
    let x = R() * 300 - 150, z = R() * 300 - 150, a = R() * 6.3; const line = [{ x, z }]; for (let i = 0; i < 25; i++) { a += (R() - 0.5) * (k % 3 ? 0.6 : 3); const d = 2 + R() * 60; x += Math.cos(a) * d; z += Math.sin(a) * d; line.push({ x, z }); }
    const q = line[Math.floor(R() * 26)], stop = { x: q.x + R() * 8 - 4, z: q.z + R() * 8 - 4 }, p = ctx.laMakePath(line); let best = 0, bd = Infinity; const at = ctx.at0 || vm.runInContext('at0', ctx);
    for (let t = 0; t <= p.len; t += 0.5) { slow++; const w = at(p, t), d = Math.hypot(w.x - stop.x, w.z - stop.z); if (d < bd) { bd = d; best = t; } }
    assert.equal(ctx.laHomeLine({ line, stop }).stopS, Math.min(p.len, best + 20.5));
  }
  assert.ok(asked.n < slow * 0.6, `${asked.n} places asked for, before ${slow}`);
});
const ahead = () => {
  const made = [], waits = [], files = Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['t' + i, `f${i % 7}.webp`])), ctx = vm.createContext({ TERRAIN_TEXTURE_FILES: files, document: { hidden: false, createElement: () => { const i = {}; made.push(i); return i; } }, keloNextFrame: () => new Promise(r => waits.push(r)) });
  vm.runInContext('let laPicturesHeld = null;\n' + cut(read('lamap.js'), 'laPicturesAhead'), ctx); return { made, ctx, frame: async () => { waits.splice(0).forEach(r => r()); await new Promise(r => setImmediate(r)); } };
};
test('two pictures a frame, each asked for once', async () => {
  const { made, ctx, frame } = ahead(); vm.runInContext('laPicturesAhead(); laPicturesAhead()', ctx); assert.equal(made.length, 2);
  for (let i = 0; i < 8; i++) { const n = made.length; await frame(); assert.ok(made.length - n <= 2); }
  assert.deepEqual(made.map(i => i.src), ['f0.webp', 'f1.webp', 'f2.webp', 'f3.webp', 'f4.webp', 'f5.webp', 'f6.webp']); assert.ok(made.every(i => i.crossOrigin === 'anonymous')); assert.equal(vm.runInContext('laPicturesHeld.length', ctx), 7);
});
test('let go: the rest is not asked for; a hidden tab gets them all at once', async () => {
  const a = ahead(); vm.runInContext('laPicturesAhead(); laPicturesHeld = null', a.ctx); await a.frame(); await a.frame(); assert.equal(a.made.length, 2);
  const b = ahead(); vm.runInContext('document.hidden = true; laPicturesAhead()', b.ctx); assert.equal(b.made.length, 7);
});
