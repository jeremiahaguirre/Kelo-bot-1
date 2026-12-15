'use strict';

// The canoe's and kayak's paddle strokes (js/vehicles.js boatPaddleStroke): only the rowboat's oars swung; the canoe
// and kayak models (fix/std-blender-vehicles) carry a `paddle` node with its rest pose in his hands.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'vehicles.js'), 'utf8');
// the stroke on its own, with the real three.js (the bundle sandbox stubs THREE)
function loadStroke() {
  const ctx = vm.createContext({ THREE: require('three') });
  vm.runInContext(src.slice(src.indexOf('const PADDLE_KAYAK'), src.indexOf('function vehicleRideFrame')), ctx);
  return { run: code => JSON.parse(JSON.stringify(vm.runInContext(code, ctx))) };
}

describe('paddle stroke', () => {
  const tipAt = (kayak, p, amp) => `(() => {
      const paddle = new THREE.Group();
      paddle.position.set(-1.3, 0.7, -0.1);
      paddle.userData.restPos = paddle.position.clone();
      paddle.userData.restQuat = ${kayak ? 'null' : 'new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -1.2)'};
      boatPaddleStroke(paddle, ${p}, ${amp}, ${kayak});
      paddle.updateMatrixWorld(true);
      const tip = ${kayak ? '[1, -1].map(s => new THREE.Vector3(0, 0, s * 1.15).applyMatrix4(paddle.matrixWorld))' : '[new THREE.Vector3(1.45, 0, 0).applyMatrix4(paddle.matrixWorld)]'};
      return tip.map(t => [t.x, t.y, t.z]).concat([[paddle.position.x, paddle.position.y, paddle.position.z]]);
    })()`;
  it('the canoe blade sweeps fore and aft through the stroke and is at rest with no speed', () => {
    const { run } = loadStroke();
    const rest = run(tipAt(false, 1, 0)), fwd = run(tipAt(false, -Math.PI / 2, 1)), back = run(tipAt(false, Math.PI / 2, 1));
    assert.deepEqual(rest[1], [-1.3, 0.7, -0.1]);
    assert.ok(Math.abs(fwd[0][0] - back[0][0]) > 0.5, `blade x ${fwd[0][0]} vs ${back[0][0]}`);
    assert.ok(Math.abs(fwd[0][2] - back[0][2]) < 1e-9, 'the blade stays on its side');
  });
  it('each kayak blade dips in turn', () => {
    const { run } = loadStroke();
    const a = run(tipAt(true, Math.PI / 2, 1)), b = run(tipAt(true, -Math.PI / 2, 1)), r = run(tipAt(true, 0.3, 0));
    assert.ok(Math.abs(r[0][1] - r[1][1]) < 1e-9, 'level at rest');
    assert.ok(a[0][1] < a[1][1] - 0.3 && b[1][1] < b[0][1] - 0.3, JSON.stringify([a, b]));
  });
});
