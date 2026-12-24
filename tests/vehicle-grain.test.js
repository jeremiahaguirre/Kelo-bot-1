'use strict';
// The relief and the picture of a vehicle's paint and rubber are not drawn where one repeat of it is under five dots (js/vehiclesurfaces.js), and come back
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');
describe('the grain of the vehicles', () => {
  it('goes further off, comes back near by, with some slack between', async () => {
    const THREE = await import('three'), ctx = createGameContext(['js/surfaces.js', 'js/vehiclesurfaces.js'], { THREE: { ...THREE } });
    const r = JSON.parse(runInCtx(ctx, `(() => { const nm = new THREE.Texture(), make = key => { const m = new THREE.MeshStandardMaterial(); m.normalMap = nm; m.userData.surfaceKey = key; return new THREE.Mesh(new THREE.BufferGeometry(), m); }, L = [make('paint'), make('rubber'), new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ normalMap: nm }))];
      const out = [], at = d => { const T = vehicleGrainTurns(L, d); T.go.forEach(o => vehicleGrainOff(o.material)); T.back.forEach(o => vehicleGrainOn(o.material)); out.push(L.map(o => (o.material.normalMap === nm ? 1 : 0)).join('')); };
      [200, 80, 40, 52, 60, 105, 120].forEach(at); L[0].material.clone(); const m = new THREE.MeshStandardMaterial(), pic = new THREE.Texture(); m.map = pic; m.userData.surfaceKey = 'steel'; m.userData.surfaceOwn = [0.2, 0.4, 0.1]; m.color.setRGB(0.4, 0.8, 0.2); const c = () => m.color.toArray().map(v => v.toFixed(3)).join(); vehicleGrainOff(m); out.push(m.map === null ? c() : 'kept'); vehicleGrainOn(m); out.push(m.map === pic ? c() : 'lost'); return JSON.stringify(out); })()`));
    assert.deepEqual(r, ['111', '011', '001', '001', '011', '011', '111', '0.200,0.400,0.100', '0.400,0.800,0.200']);
  });
});
