'use strict';
// Hands and items #7: Coastal Beach Gear's real goods, one maple board at its size, the surfboard held at its own body (BUG-331, BUG-359)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
it('all that Coastal Beach Gear sells stands on its shelves as a real model', () => {
  const s = read('js/lacoast.js'), g = s.slice(s.indexOf('function laBeachGear('), s.indexOf('function laBeachBikes(')), h = read('js/lahollywood.js');
  const files = new Function('return ' + h.slice(h.indexOf('const LA_GARMENT_FILES = ') + 25, h.indexOf('};', h.indexOf('const LA_GARMENT_FILES = ')) + 1))(), size = new Function('return ' + h.slice(h.indexOf('const LA_GARMENT_SIZE = ') + 24, h.indexOf('};', h.indexOf('const LA_GARMENT_SIZE = ')) + 1))();
  const sold = [...g.matchAll(/\{ id: '(cb-[a-z]+)', name/g)].map(m => m[1]); assert.equal(sold.length, 8);
  for (const id of sold) { const k = g.match(new RegExp(`(?:row|put\\(slots,)\\(?\\s*'([a-z]+)', '${id}'`)); assert.ok(k, id + ' has a place on a shelf'); assert.ok(files[k[1]] && size[k[1]], k[1]); assert.ok(fs.existsSync(path.join(__dirname, '../assets/models/items', files[k[1]])), files[k[1]]); }
  assert.ok(!/laProducts\(|SphereGeometry|ConeGeometry/.test(g), 'no stand-ins');
});
it('a rolled beach umbrella is as slim as its pole and cloth, and as long as it was', () => {
  const h = read('js/lahollywood.js'), F = new Function('THREE', h.slice(h.indexOf('function laUmbrellaFurled('), h.indexOf('function laFetchGarmentGlb(')) + 'return laUmbrellaFurled;')(THREE), root = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2, 8).translate(0, 1, 0), new THREE.MeshBasicMaterial()); pole.material.name = 'pole'; const cloth = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.3, 12, 4).translate(0, 1.85, 0), new THREE.MeshBasicMaterial()); cloth.material.name = 'stripe1'; root.add(pole, cloth);
  const s = new THREE.Box3().setFromObject(F(root)).getSize(new THREE.Vector3()); assert.ok(s.x < 0.15 && s.z < 0.15 && Math.abs(s.y - 2) < 0.01, JSON.stringify(s));
});
it('one maple board is the board of his wood shop, 36 x 6 x 1 in, and a cutting board stays one', () => {
  const s = read('js/itemmodels.js'), at = s.indexOf('function imHardwoodBoardModel('), b = new Function('imKit', 'IM', s.slice(at, s.indexOf('function imLumberModel(')) + 'return imHardwoodBoardModel;')(() => ({ box: (l, t, w) => [l, t, w], done: x => x }), {})('a maple board');
  assert.deepEqual(b.map(q => +(q / 0.0254).toFixed(3)), [36, 1, 6]);
  const rules = s.split('\n').filter(l => /^ {2}\[\/.*board/.test(l)), first = n => rules.find(l => new RegExp(l.slice(l.indexOf('[/') + 2, l.lastIndexOf('/, '))).test(n)) || '';
  assert.ok(first('a maple board').includes('imHardwoodBoardModel')); assert.ok(first('a maple cutting board').includes('imCuttingBoardModel')); assert.ok(!first('a skateboard').includes('Hardwood'));
});
it('a surfboard is held at its own body: not as thick as its fin, nor as wide by its tail as at its middle', () => {
  const s = read('js/longtools.js'); assert.ok(/mids\.length >> 1/.test(s) && s.includes('S.wideAt(')); assert.ok(read('js/lahollywood.js').includes("kind === 'surfboard' || kind === 'furled') g.userData.longKind = 'bar'"));
});
it('at the waste drums he handles the filters from the far corner of the pan, clear of the pump\'s pipe (BUG-475)', () => {
  const s = read('js/oilchange.js'), num = re => +s.match(re)[1], pan = num(/const OIL_HOME = \{ pan: \{ x: [-\d.]+, z: ([\d.]+)/), drum = num(/drums: \[\{[^}]*\}, \{ x: [-\d.]+, z: ([\d.]+)/), pipe = drum + 0.12 + 0.07 + 0.8;   // (where the pipe hangs down)
  const old = num(/H\.z \+ \(n === K\.airOld \? [\d.]+ : ([\d.]+)\)/), fresh = num(/H\.pan\.z \+ \(air \? [\d.]+ : ([\d.]+)\)/);
  for (const q of [old, fresh]) assert.ok(pan + q - pipe > 0.84, `${pan + q - pipe} from the pipe, he leans 0.5 in over the pan`);
});
