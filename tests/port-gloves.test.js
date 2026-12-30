'use strict';
// The bead blaster, the depowdering box, the MJF station and the waterjet: his arms go in through the ports in the long rubber gloves that hang there (he stood 45 cm off, bare
// fingertips at the rims). The gloves are a part of their own in both files, so they can go onto his hands.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const nodes = f => { const b = fs.readFileSync(path.join(ROOT, f)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); return j.nodes.filter(q => q.mesh !== undefined).map(q => ({ name: q.name, lo: j.accessors[j.meshes[q.mesh].primitives[0].attributes.POSITION].min, hi: j.accessors[j.meshes[q.mesh].primitives[0].attributes.POSITION].max })); };
for (const [key, ring] of [['beadblast', 1.348], ['depowder', 1.1144], ['mjfstation', 1.115], ['waterjet', 0.775]]) test(key + ': the hanging gloves are a part of their own, in from the rings', () => {
  const g = nodes(`assets/models/workshop/machines/${key}.glb`).filter(q => /^gloves__/.test(q.name));
  assert.equal(g.length, 1); assert.ok(g[0].hi[1] > ring && g[0].lo[1] < ring, 'at the height of the rings'); assert.ok(g[0].hi[2] - g[0].lo[2] > 0.2, 'reaching in');
  assert.match(read('js/machinemodels.js'), new RegExp(`mmFinish\\(g, '${key}', \\{ (nozzle|brush), gloves,`));
});
test('his arms go in before the work begins and come out before the part does', () => {
  const s = read('js/additive.js'), f = s.slice(s.indexOf('function postStop('), s.indexOf('// --- Out of the big printers'));
  const i = f.indexOf('await amPortArms('), w = f.indexOf('await machineStep(ctx, title'), o = f.indexOf('await arms.out()'), t = f.indexOf('await wshTake(part)');
  assert.ok(i > 0 && i < w && w < o && o < t);
});
test('his arms in, he stays where he stands: no more steps back from the moving lance; free again as they come out', () => {
  const s = read('js/additive.js'), f = s.slice(s.indexOf('async function amPortArms('), s.indexOf('function postStop('));
  assert.ok(f.indexOf('glide(1,') < f.indexOf('skinAway.still = true') && f.indexOf('skinAway.still = true') < f.indexOf('skinAway.still = false'));
  assert.match(read('js/skins.js'), /if \(!t \|\| A\.still \|\|/);
});
