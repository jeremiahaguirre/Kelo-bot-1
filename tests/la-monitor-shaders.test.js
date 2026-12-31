// Kelo-bot-1: the film hall's monitors on Low take the finished colour, as the screen does (js/lastudio.js laHallViewKind, BUG-752). A picture asked for in linear
// colour made every shader of the set and of Kelo anew, in the one frame of the first look.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../js/lastudio.js'), 'utf8'), from = src.indexOf('function laHallViewKind(V) {'), code = src.slice(from, src.indexOf('\nfunction ', from + 10));
const made = async (THREE, first, then) => {
  const world = { composer: first }, kind = new Function('THREE', 'renderer', 'W', `${code.replaceAll('typeof postComposer', 'typeof W.composer').replaceAll('&& postComposer', '&& W.composer')}\nreturn laHallViewKind;`)(THREE, { outputColorSpace: THREE.SRGBColorSpace }, world);
  const V = { rt: null, shown: null, screens: [0, 1].map(() => new THREE.Mesh(new THREE.PlaneGeometry(1, 1))) }; kind(V);
  const was = { rt: V.rt, mat: V.screens[0].material, gone: 0 }; V.rt.addEventListener('dispose', () => was.gone++); V.screens[0].material.addEventListener('dispose', () => was.gone++);
  if (then !== undefined) { world.composer = then; kind(V); }
  return { V, was };
};
// what three.js makes a shader by, of where the picture goes: node_modules/three/src/renderers/webgl/WebGLPrograms.js
const asks = (THREE, rt) => (rt === null || rt.isXRRenderTarget === true ? { tone: true, out: rt ? rt.texture.colorSpace : THREE.SRGBColorSpace } : { tone: false, out: THREE.LinearSRGBColorSpace });

describe('the film hall\'s monitors', () => {
  it('without the post chain the shaders are those of the screen, and both show the picture as it is', async () => {
    const THREE = await import('three'), { V } = await made(THREE, null);
    assert.deepEqual(asks(THREE, V.rt), asks(THREE, null));
    for (const q of V.screens) { assert.equal(q.material.uniforms.map.value, V.rt.texture); assert.doesNotMatch(q.material.fragmentShader, /tonemapping|colorspace/); }
  });
  it('with it the picture is linear, as the post chain\'s own', async () => {
    const THREE = await import('three'), { V } = await made(THREE, {});
    assert.deepEqual(asks(THREE, V.rt), asks(THREE, new THREE.WebGLRenderTarget(4, 4)));
    assert.equal(V.screens[1].material.map, V.rt.texture);
  });
  it('another level in the middle of a shoot: both screens change over, the old ones are let go; the same level changes nothing', async () => {
    const THREE = await import('three'), a = await made(THREE, null, {}), b = await made(THREE, null, null);
    assert.equal(a.was.gone, 2); assert.notEqual(a.V.rt, a.was.rt); assert.ok(a.V.screens.every(q => q.material.map === a.V.rt.texture));
    assert.equal(b.was.gone, 0); assert.equal(b.V.rt, b.was.rt);
  });
});
