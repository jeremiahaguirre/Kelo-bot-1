'use strict';
// js/shaderwarm.js prepares shaders with stand-ins for the things in the scene. A thing something else is made from (Object.create) gets a hidden
// class of its own in the browser, for good: 819 of 4455 visible things had one, and a frame on Workshop floor 3 took 12 % longer than on main (BUG-428)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

describe('the shaders\' stand-ins', () => {
  const src = read('shaderwarm.js'), fn = vm.runInNewContext('(' + src.match(/function shaderWarmProxy\(obj\) \{[\s\S]*?\n {4}\}/)[0] + ')', {});
  it('are copies: all of the real one but its children, and it itself is no prototype and is left as it was', () => {
    const geo = new THREE.BoxGeometry(), mat = new THREE.MeshStandardMaterial(), skin = new THREE.SkinnedMesh(geo, mat); skin.bind(new THREE.Skeleton([new THREE.Bone()]));
    const batch = new THREE.InstancedMesh(geo, mat, 3); batch.setColorAt(0, new THREE.Color(1, 0, 0));
    for (const o of [new THREE.Mesh(geo, mat), new THREE.Points(geo, mat), new THREE.Sprite(), skin, batch]) {
      o.add(new THREE.Group()); o.castShadow = o.receiveShadow = true; const before = Object.keys(o).join(), p = fn(o);
      assert.ok(!Object.prototype.isPrototypeOf.call(o, p), o.type + ': not made from the real one');
      assert.equal(Object.getPrototypeOf(p), Object.getPrototypeOf(o)); assert.ok(p instanceof o.constructor);
      for (const k of [...Object.getOwnPropertyNames(o)]) if (k !== 'children') assert.equal(p[k], o[k], o.type + '.' + k);
      assert.equal(p.children.length, 0); assert.equal(o.children.length, 1); assert.equal(Object.keys(o).join(), before);
      Object.defineProperty(p, 'material', { value: null, writable: true }); assert.ok(o.material, 'a dressed stand-in leaves the real one alone');
    }
  });
  it('no thing in the scene is a prototype, at home or on the way to LA', () => {
    for (const f of ['shaderwarm.js', 'latrip.js']) assert.deepEqual([...read(f).replace(/\/\/.*$/gm, '').matchAll(/Object\.create\((?!Object\.getPrototypeOf|null)([\w.]+)\)/g)].map(m => m[1]).filter(x => x !== 'from' && x !== 'scene'), [], f);
  });
});
