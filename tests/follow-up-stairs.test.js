'use strict';
// BUG-815: up every stair he walked out of the picture for 1 to 2.5 s. The orbit controls never let the lens stand lower than what it looks at (js/scene.js maxPolarAngle):
// they pushed it up in every frame, Follow (js/followcam.js fcamFrame) took that for another view having had the camera, and began its look anew each time.
// With the real OrbitControls of three.js
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), scene = fs.readFileSync(path.join(__dirname, '../js/scene.js'), 'utf8');
const cut = name => { const i = src.indexOf('function ' + name + '('); return i < 0 ? '' : src.slice(i, src.indexOf('\n}', i) + 2); };

describe('Follow up a stair (BUG-815)', () => {
  const set = async () => {
    const THREE = await import('three'), { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
    const camera = new THREE.PerspectiveCamera(), controls = new OrbitControls(camera);
    controls.maxPolarAngle = Function('return ' + scene.match(/controls\.maxPolarAngle = ([^;]+);/)[1])(); controls.minDistance = 0.5;
    const ctx = vm.createContext({ camera, controls, exploreCam: {}, Math }); vm.runInContext(cut('fcamLookUp') + '\nthis.up = typeof fcamLookUp === "function" ? fcamLookUp : () => {};', ctx);
    return { camera, controls, up: ctx.up, usual: controls.maxPolarAngle };
  };
  it('the lens below him on the stairs stays where Follow put it', async () => {
    const { camera, controls, up } = await set();
    for (const [y, look] of [[7.2, 7.6], [12.6, 14.6], [12.9, 17]]) {
      camera.position.set(46.1, y, -3.9); controls.target.set(47, look, -1.2); up(); controls.update();
      assert.ok(Math.abs(camera.position.y - y) < 0.02 && Math.abs(camera.position.z + 3.9) < 0.02, `looking up ${(look - y).toFixed(1)} the lens is moved to ${camera.position.toArray().map(v => v.toFixed(2))}`);
    }
  });
  it('the limit is the usual one again on the level, and for every other view', async () => {
    const { camera, controls, up, usual } = await set();
    camera.position.set(0, 1, 4); controls.target.set(0, 3, 0); up(); assert.ok(controls.maxPolarAngle > usual);
    camera.position.set(0, 4, 4); up(); assert.equal(controls.maxPolarAngle, usual);
    camera.position.set(0, 1, 4); up(); up(true); assert.equal(controls.maxPolarAngle, usual);
  });
  it('it is asked in every frame of Follow, and let go with it', () => { assert.match(cut('fcamFrame'), /fcamLookUp\(\);/); assert.match(cut('fcamLetGo'), /fcamLookUp\(true\)/); });
});
