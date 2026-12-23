'use strict';
// A lamp's glint is as wide as a lamp and a pane stands in the shade of its roof (BUG-323: two white stars in the welding studio's window).
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadReal } = require('./north-real');
const { run } = loadReal();

test('lamps are thrown back no sharper than a lamp, the sun and the sky as the surface is', () => {
  const s = run('THREE.ShaderChunk.lights_fragment_begin'), at = q => { const i = s.indexOf(q); assert.ok(i >= 0 && s.indexOf(q, i + 1) < 0, 'once: ' + q); return i; };
  const wide = at('material.roughness = max( keloRough, ' + run('KELO_LAMP_GLINT') + ' );'), own = at('material.roughness = keloRough;');
  assert.ok(wide < at('PointLight pointLight;') && at('SpotLight spotLight;') < own, 'point and spot lamps between the two');
  assert.ok(own < at('SunLight sunLight;') && own < at('DirectionalLight directionalLight;') && own < at('#if defined( RE_IndirectSpecular )'), 'the sun and the sky after them');
  assert.ok(wide > s.indexOf('IncidentLight directLight;'), 'the welding arc (js/weldlook.js) finds its place before it');
});

test('a pane takes shade and throws none', () => {
  const r = run(`(() => { const keep = [scene, graphics]; scene = new THREE.Group(); graphics = () => ({ castMin: 0.1 });
    const M = (o, u) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.1), new THREE.MeshStandardMaterial(o)); Object.assign(m.userData, u); scene.add(m); return m; };
    const all = [M({ transparent: true, opacity: 0.12, roughness: 0.06 }), M({ transparent: true, opacity: 0.5, roughness: 0.8 }), M({ transparent: true, opacity: 0.12, roughness: 0.06 }, { noShadow: true }), M({})];
    try { updateShadowCasters(); return JSON.stringify(all.map(m => [m.receiveShadow, m.castShadow])); } finally { [scene, graphics] = keep; } })()`);
  assert.deepEqual(JSON.parse(r), [[true, false], [false, false], [false, false], [true, true]]);
});
