'use strict';
// The state things are in (js/matterstate.js): hot metal cools back to its own look, indoors stays dry, cloth hangs from its edge.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();

it('a hot thing glows, cools and is itself again; one taken away is let go', () => {
  const r = JSON.parse(run(`(() => { const own = new THREE.MeshStandardMaterial({ color: 0x888888 }), m = new THREE.Mesh(new THREE.BoxGeometry(), own); scene.add(m); hotThing(m, { heat: 1, secs: 2 });
    const a = [m.material !== own, m.material.emissive.r + m.material.emissive.g]; hotFrame(2); const b = [hotThings.get(m).heat, m.material.emissive.r + m.material.emissive.g]; hotFrame(8);
    const c = [hotThings.size, m.material === own]; hotThing(m, { heat: 1, secs: 9 }); scene.remove(m); hotFrame(0.01); return JSON.stringify([a, b, c, hotThings.size, m.material === own]); })()`));
  assert.ok(r[0][0] && r[0][1] > r[1][1] && r[1][1] > 0); assert.ok(Math.abs(r[1][0] - 0.5) < 1e-6);
  assert.deepEqual(r.slice(2), [[0, true], 0, true]);
});
it('no glow you could not see: metal below about 500 C is dark', () => { assert.equal(run('hotColour(0.17, new THREE.Color()).getHex()'), 0); });
it('his bed, the shop floors and the hangars are under a roof; the street and the roofs are not', () => {
  const dry = (x, y, z) => run(`matterDryBoxes().some(b => ${x} > b[0] && ${x} < b[1] && ${z} > b[2] && ${z} < b[3] && ${y} < b[4])`);
  const P = JSON.parse(run('JSON.stringify({ bed: TOWN_LOCATIONS.bed, W: WORKSHOP_SITE, N: NORTH_BUILDING, H: NORTH_HANGAR })'));
  assert.ok(dry(P.bed.x, 1.5, P.bed.z) && dry(P.W.x, 2, P.W.z) && dry(P.N.x, 22, P.N.z) && dry(P.H.x, 1, P.H.z));
  assert.ok(!dry(P.bed.x, 1.5, P.bed.z + 9) && !dry(P.W.x, 21, P.W.z) && !dry(0, 1, 9));
  assert.equal(run('MATTER_WET_OK'), true);
});
it('cloth keeps its held edge still', () => {
  const v = run(`(() => { const m = clothSway(new THREE.MeshStandardMaterial(), { edge: 'x', at: -0.45, len: 0.9, give: 0.1 }); const s = { uniforms: {}, vertexShader: '#include <begin_vertex>' }; m.onBeforeCompile(s); return s.vertexShader; })()`);
  assert.ok(/position\.x - -0\.4500/.test(v) && /kWave \* 0\.1000 \* kS/.test(v));
});
