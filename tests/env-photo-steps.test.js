'use strict';
// js/realism.js envPhotoSteps: a sky photo unpacked a few rows at a time is, number for number, what three.js makes of the whole file
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
it('all three sky photos: the same picture as three.js reads at once, in many small steps', async () => {
  const { HDRLoader } = await import('three/addons/loaders/HDRLoader.js');
  const src = fs.readFileSync(path.join(__dirname, '../js/realism.js'), 'utf8'), at = src.indexOf('function* envPhotoSteps'), steps = vm.runInThisContext('(' + src.slice(at, src.indexOf('function envPhotoLoad', at)) + ')');
  for (const f of fs.readdirSync(path.join(__dirname, '../assets/hdri')).filter(q => q.endsWith('.hdr'))) {
    const file = fs.readFileSync(path.join(__dirname, '../assets/hdri', f)), buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), whole = new HDRLoader().parse(buffer), it = steps(new HDRLoader(), buffer);
    let n = 0, r; while (!(r = it.next()).done) n++;
    assert.ok(n >= 32, f + ' steps ' + n); assert.deepEqual([r.value.width, r.value.height, r.value.type], [whole.width, whole.height, whole.type]);
    assert.ok(Buffer.from(r.value.data.buffer).equals(Buffer.from(whole.data.buffer)), f);
  }
  const it2 = steps({ parse: () => 'whole' }, new Uint8Array(600).buffer); assert.equal(it2.next().value, 'whole');
});
