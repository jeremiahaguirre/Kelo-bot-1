'use strict';
// The clouds are drawn in one go but where the moon stands among them; a moon that is under the ground does not count (js/cloudpuffs.js: by day, in every view that way, 55 draws)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js/cloudpuffs.js'), 'utf8');
const on = moonY => {
  const mat = () => new THREE.SpriteMaterial({ transparent: true }), top = mat(), base = mat(), group = new THREE.Group(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 5000); scene.add(group);
  for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(i % 2 ? top : base); s.position.set(i * 12 - 60, 180, -900); s.scale.set(20, 16, 1); group.add(s); }
  const moon = new THREE.Sprite(mat()); moon.position.set(0, moonY, -600); moon.scale.set(60, 60, 1); scene.add(moon); camera.position.set(0, 5, 0); camera.lookAt(0, 5, -10); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const P = new Function('THREE', 'scene', 'camera', 'cloudGroup', 'cloudTopMat', 'cloudBaseMat', 'moonSprite', 'window', 'pictureBatchReady', 'chunkShadowPhase', src.replace(/if \(typeof keloEveryFrame[^\n]*/, '') + 'cloudPuffsMake(); cloudPuffsLook(camera); return cloudPuffs;')(THREE, scene, camera, group, top, base, moon, {}, () => true, false); return [P.on, P.n];
};
test('the moon up before a cloud: one by one, as before', () => assert.deepEqual(on(180), [false, 0]));
test('the moon under the ground: in one go, all of them', () => assert.deepEqual(on(-219), [true, 10]));
