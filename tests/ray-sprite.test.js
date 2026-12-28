'use strict';
// js/scene.js raysPassSprites: a ray without a camera through a truck with a puff of steam on it (his snowshoes laid on it, js/snowgear.js gearVehBed)
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

it('a ray from no camera passes a puff of steam and still finds the truck behind it; with a camera the puff is hit as before', async () => {
  const T = await import('three'), src = fs.readFileSync(path.join(__dirname, '../js/scene.js'), 'utf8').match(/function raysPassSprites\(T\) \{[\s\S]*?\n {4}\}/)[0];
  const g = new T.Group(), box = new T.Mesh(new T.BoxGeometry(2, 1, 2)), puff = new T.Sprite(new T.SpriteMaterial()); puff.position.y = 2; g.add(box, puff); g.updateMatrixWorld(true);
  const down = new T.Raycaster(new T.Vector3(0, 6, 0), new T.Vector3(0, -1, 0));
  assert.throws(() => down.intersectObject(g, true));   // (three.js by itself)
  const fix = new Function(`${src}; return raysPassSprites;`)(); fix(T); fix(T);
  const hits = down.intersectObject(g, true); assert.equal(hits[0].object, box); assert.ok(Math.abs(hits[0].point.y - 0.5) < 1e-9);
  const cam = new T.PerspectiveCamera(); cam.position.set(0, 2, 5); cam.updateMatrixWorld(true); const seen = new T.Raycaster(); seen.setFromCamera(new T.Vector2(0, 0), cam);
  assert.ok(seen.intersectObject(g, true).some(h => h.object === puff));
});
