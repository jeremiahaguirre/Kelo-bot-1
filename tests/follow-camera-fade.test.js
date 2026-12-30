'use strict';
// What comes between the lens and him fades as a whole: a machine's look is one mesh for every material (js/machinelooks.js)
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), from = src.indexOf('const fcamFades ='), to = src.indexOf('// (the view is not over his shoulder now');
describe('the follow camera\'s fading', () => {
  it('all meshes of a machine\'s part fade together, and come back together', () => {
    const ctx = vm.createContext({ THREE, console, Map, WeakMap, performance: { now: () => ctx.t }, t: 1000, fcamOpened: new Map(), fcamMeshes: new Map(), fcamNear: [], fcamOwn: null, fcamIsOwn: () => false, fcamRide: () => null, EXPLORE_ARM_AXES: [], fcamView: { p: { x: 0, y: 0, z: 0 } }, camera: { fov: 56, aspect: 16 / 9 }, fcamPivot: { x: 0, y: 0, z: 5 }, state: {}, keloGroup: { position: { x: 0, y: -1, z: 5 }, rotation: { y: 0 } } });
    const K = [...src.matchAll(/^const (FCAM_FADE\w+)[^\n]*/gm)].map(m => m[0]).join('\n');
    vm.runInContext('var fcamAtWork = () => false;' + K + '\nfunction fcamMeets() { return true; }\nfunction fcamAlong() { return fcamNear; }\nfunction fcamMeshHit(c) { return c.hit ? 1 : Infinity; }\n' + src.slice(from, to) + '\nthis.F = { fcamFades, fcamFadeStep };', ctx);
    const unit = new THREE.Group(), M = Array.from({ length: 9 }, () => { const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); o.userData.mlLook = true; unit.add(o); return o; }), own = M.map(o => o.material);
    ctx.fcamNear.push({ o: M[0], solid: true, hit: true, box: [-1, -1, 1, 1, 1, 2] }, ...M.slice(1).map(o => ({ o, solid: true, hit: false, box: [-1, -1, 1, 1, 1, 2] })));
    const look = n => { for (let i = 0; i < n; i++) { ctx.t += 100; ctx.F.fcamFadeStep({ x: 0, y: 0, z: 5 }, 0.05); const op = M.map(o => (o.material.transparent ? o.material.opacity : 1)); assert.ok(Math.max(...op) - Math.min(...op) < 0.02, 'together: ' + op.map(v => v.toFixed(2))); } return M[0].material.opacity; };
    assert.ok(look(30) < 0.5, 'faded');
    ctx.fcamNear[0].hit = false;
    look(60);
    M.forEach((o, i) => assert.equal(o.material, own[i]));
    assert.equal(ctx.F.fcamFades.size, 0);
  });
});
