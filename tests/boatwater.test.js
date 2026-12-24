'use strict';
// The lake stays out of an open boat (js/boatwater.js, BUG-463): the hull's half width measured off the model, and what the water's shader leaves out
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), THREE = require('three');
const load = () => new Function('THREE', 'keloEveryFrame', 'state', 'vehicleMeshes', fs.readFileSync(path.join(__dirname, '../js/boatwater.js'), 'utf8') + '\nreturn { BOAT_DRY, boatDry, boatDryOutline, boatDryMaterial, boatMistOff, boatMist, BOAT_MIST_CLEAR };')(THREE, () => {}, {}, {});
it('the outline is the hull, not a thwart in it nor the oars, wherever the boat lies', () => {
  const F = load(), m = new THREE.Group(), mat = () => new THREE.MeshStandardMaterial();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.8, 1.2, 32, 1, true), mat()); hull.scale.x = 2.4; m.add(hull);
  const thwart = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.8), mat()); thwart.position.y = F.BOAT_DRY.high; m.add(thwart);
  const oarL = new THREE.Group(); oarL.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 5), mat())); m.add(oarL); m.userData.oarL = oarL;
  m.position.set(30, -0.2, 25); m.rotation.y = 0.7; m.updateMatrixWorld(true);
  const o = F.boatDryOutline(m), mid = F.BOAT_DRY.N / 2, at = y => 1 + 0.4 * y / 1.2;   // (its radius at that height)
  assert.ok(Math.abs(o.x1 - 2.83) < 0.02 && Math.abs(o.x0 + 2.83) < 0.02, `${o.x0} ${o.x1}`);
  for (const k of ['low', 'high']) { const half = at(F.BOAT_DRY[k]); for (const i of [mid - 1, mid]) assert.ok(Math.abs(o[k][i] - half) < 0.03, `${k} ${o[k][i]} for ${half}`); assert.ok(o[k][0] < 0.5); assert.equal(o[k].length, F.BOAT_DRY.N); }
  assert.equal(hull.material.side, THREE.FrontSide);
  assert.equal(F.boatDryOutline(new THREE.Group()), null);
});
it('the lake keeps its own shader and gets the hull left out once', () => {
  const F = load(), mat = new THREE.MeshStandardMaterial(); let n = 0; mat.onBeforeCompile = s => { n++; s.fragmentShader = 'varying vec3 vKeloW;\n' + s.fragmentShader; };
  F.boatDryMaterial(mat); F.boatDryMaterial(mat);
  const s = { uniforms: {}, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; mat.onBeforeCompile(s);
  assert.equal(n, 1); assert.equal(s.fragmentShader.split('boatDryX.z > 0.5').length, 2); assert.ok(s.uniforms.boatDryInv && s.uniforms.boatDryLow.value.length === F.BOAT_DRY.N);
});
it('the dawn mist of js/weather.js keeps out of the boat: thinned to nothing beyond its ends, and nothing solid', () => {
  const F = load(), mat = F.boatMistOff(new THREE.MeshBasicMaterial()), B = THREE.ShaderLib.basic, s = { uniforms: {}, vertexShader: B.vertexShader, fragmentShader: B.fragmentShader }; mat.onBeforeCompile(s);
  assert.equal(s.uniforms.boatMist, F.boatMist); assert.ok(s.vertexShader.includes('vBoatMist = (') && s.fragmentShader.indexOf('boatMist.xy') < s.fragmentShader.indexOf('#include <opaque_fragment>') && s.fragmentShader.includes('boatMist.xy'));
  assert.ok(F.BOAT_MIST_CLEAR[0] > 4.16, 'the canoe is 4.16 from its middle to its end');
  const w = fs.readFileSync(path.join(__dirname, '../js/weather.js'), 'utf8'); assert.ok(w.includes('boatMistOff(mMat)') && w.includes("solidPass = 'morning mist'"));
});
