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

test('a town room keeps the shade of its roof and front while they are hidden (BUG-314)', () => {
  const r = run(`(() => { const box = (w, h, d, x, y, z, o = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial(o)); m.position.set(x, y, z); return m; };
    const root = new THREE.Group(), front = new THREE.Group(), roof = new THREE.Group(); root.position.set(5, 1, 7); root.scale.setScalar(2); root.add(front, roof);
    roof.add(box(4, 0.1, 3, 0, 2.5, 0)); front.add(box(4, 1.5, 0.1, 0, 0.75, 1.5), box(2, 1, 0.1, 0, 2, 1.5, { transparent: true, opacity: 0.3 }));
    const s = interiorShade({ root, front, roof }); s.geometry.computeBoundingBox(); const b = s.geometry.boundingBox;
    return JSON.stringify([s.castShadow, s.material.colorWrite, s.geometry.attributes.position.count / 3, b.min.toArray().concat(b.max.toArray()).map(v => +v.toFixed(3)), Boolean(interiorShade({ root, front: new THREE.Group(), roof: new THREE.Group() }))]); })()`);
  assert.deepEqual(JSON.parse(r), [true, false, 24, [-2, 0, -1.5, 2, 2.55, 1.55], false]);
});

test('the Workshop\'s hall lamp hangs over the floor he is on, never under it (BUG-324)', () => {
  const [f1, f2, f3, eave] = JSON.parse(run('JSON.stringify([WS_F1, WS_F2, WS_F3, WS_EAVE])')), y = v => run(`wsBayLampY(${v})`);
  assert.ok(y(f1) < f2 - 0.3, 'floor 1: under the deck'); assert.ok(y(f2) > f2 + 3 && y(f2) < f3 - 0.3); assert.ok(y(f3) > f3 + 3 && y(f3) < eave);
  for (let v = f1, was = y(f1); v < f3; v += 0.1) { assert.ok(y(v) - was < 0.11, 'no jump on the lift'); was = y(v); }
  assert.equal(y(f3 + 5), y(f3)); assert.equal(y(-2), y(f1));
});
