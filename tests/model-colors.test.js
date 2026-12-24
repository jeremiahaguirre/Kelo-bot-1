'use strict';

// Workshop models loaded by hand (BUG-225): their linear glTF colours become the game's own sRGB numbers, once, in js/lighting.js.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
let run, load;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  load = async f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop', f)); return (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene; };
});
const srgb = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const mats = root => { const S = new Map(); root.traverse(o => { if (o.isMesh) S.set(o.material.name, o.material); }); return S; };

describe('the colours of workshop models', () => {
  it('every colour turned from linear to sRGB once, a second call and a cloned material leave it as it is', async () => {
    const fix = run('keloModelColors');
    for (const f of ['esd-bench.glb', 'planer.glb', 'selective-solder.glb', 'plasma-table.glb']) {
      const sc = await load(f), was = new Map([...mats(sc)].map(([n, m]) => [n, m.color.toArray()]));
      assert.equal(fix(sc), sc); fix(sc);
      for (const [n, m] of mats(sc)) {
        m.color.toArray().forEach((c, i) => assert.ok(Math.abs(c - srgb(was.get(n)[i])) < 1e-4, `${f} ${n}`));
        const c = m.clone(); fix({ traverse: q => q({ isMesh: true, material: c }) });
        assert.deepEqual(c.color.toArray(), m.color.toArray(), `${n} cloned`);
        assert.ok(!(m.defines && 'KELO_LINEAR_COLORS' in m.defines), `${n}: sRGB, so not said to be linear`);
      }
    }
  });
  it('a material that says it is linear stays as it is', () => {
    assert.deepEqual(JSON.parse(run(`JSON.stringify((() => { const m = new THREE.MeshStandardMaterial(); m.color.setRGB(0.2, 0.3, 0.4); m.defines.KELO_LINEAR_COLORS = ''; keloModelColors({ traverse: f => f({ isMesh: true, material: m }) }); return m.color.toArray(); })())`)), [0.2, 0.3, 0.4]);
  });
  it('both workshop loaders do it, but for the files whose own code says that they are linear', () => {
    const src = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
    assert.match(src('woodshop.js'), /rec\.scene = keloModelColors\(gltf\.scene\)/);
    assert.match(src('additive.js'), /WSH_SAYS_LINEAR\.test\(file\) \? gltf\.scene : keloModelColors\(gltf\.scene\)/);
    assert.match(src('metalbench.js'), /KELO_LINEAR_COLORS/, 'the metal bench marks its own: else take it off the list');
    assert.deepEqual(JSON.parse(run(`JSON.stringify(['metal-bench', 'metal-hand-tools', 'esd-bench', 'glove-station', '../items/nitrile-gloves'].map(f => WSH_SAYS_LINEAR.test(f)))`)), [true, true, false, false, false]);
  });
});
