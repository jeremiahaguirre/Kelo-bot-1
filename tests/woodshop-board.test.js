'use strict';

// The board he mills in the woodshop (assets/models/workshop/wood-board.glb, tools/blender/workshop/wood_board.py):
// standard US hardwood sizes at each stage, its stages as morph targets in the order the machines take it
// (jointer, planer, table saw, mitre saw), the end and edge that stay fixed where they are, and a real push stick.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const IN = 0.0254;

async function load() {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(__dirname, '..', 'assets/models/workshop/wood-board.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, THREE };
}
// The board's bounds with the stage's morph weights applied (k: 0 rough .. 4 crosscut)
function bounds(THREE, board, k) {
  const pos = board.geometry.attributes.position, mt = board.geometry.morphAttributes.position, b = new THREE.Box3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (k > 0) { const m = mt[k - 1]; v.x += m.getX(i); v.y += m.getY(i); v.z += m.getZ(i); }
    b.expandByPoint(v.applyMatrix4(board.matrixWorld));
  }
  return b;
}

describe('woodshop: the board is a real-size Blender model with its milling stages', () => {
  it('rough 4/4 x 6 x 36 in stock, then 3/4 in planed, 3-1/2 in ripped, 24 in crosscut; fence edge and left end stay', async () => {
    const { scene, THREE } = await load();
    const board = scene.getObjectByName('board');
    assert.ok(board && board.isMesh, 'a board mesh');
    const names = board.morphTargetDictionary ? Object.keys(board.morphTargetDictionary) : [];
    assert.deepEqual(names, ['jointed', 'planed', 'ripped', 'crosscut']);
    const size = k => { const b = bounds(THREE, board, k); return { b, s: b.getSize(new THREE.Vector3()) }; };
    const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${(a * 1000).toFixed(1)} mm, want ${(b * 1000).toFixed(1)} mm`);
    const r = size(0), j = size(1), p = size(2), rp = size(3), c = size(4);
    near(r.s.x, 36 * IN, 0.001, 'rough length');
    near(r.s.z, 6 * IN, 0.001, 'rough width');
    assert.ok(r.s.y > 1 * IN + 0.004, 'rough: cupped and twisted, more than its 1 in thickness top to bottom');
    near(j.s.y, 0.94 * IN, 0.0005, 'jointed: flat, a little off the face');
    near(p.s.y, 0.75 * IN, 0.0005, 'planed thickness');
    near(rp.s.z, 3.5 * IN, 0.0005, 'ripped width');
    near(c.s.x, 24 * IN, 0.0005, 'crosscut length');
    // the jointed edge on the fence (z = 0), the end against the stop (x = 0) and the jointed face (y = 0) stay put
    for (const st of [j, p, rp, c]) { near(st.b.min.z, 0, 0.0005, 'fence edge'); near(st.b.min.x, 0, 0.0005, 'left end'); near(st.b.min.y, 0, 0.0005, 'jointed face'); }
  });

  it('the push stick is about 15 in long, its sole on the board and its heel hooked over the end, with a grip mark', async () => {
    const { scene, THREE } = await load();
    const ps = scene.getObjectByName('push_stick');
    assert.ok(ps, 'push_stick node');
    assert.ok(scene.getObjectByName('grip_push'), 'grip_push mark');
    const b = new THREE.Box3().setFromObject(ps), s = b.getSize(new THREE.Vector3());
    assert.ok(Math.abs(s.x - 15 * 0.0254) < 0.02, `length ${s.x.toFixed(3)} m`);
    assert.ok(Math.abs(s.z - 0.019) < 0.002, `3/4 in plywood: ${s.z.toFixed(4)} m`);
    const sole = new THREE.Box3().setFromObject(scene.getObjectByName('push_sole'));
    assert.ok(Math.abs(sole.min.y) < 0.001, `its sole on the board's top (y = 0): ${sole.min.y.toFixed(4)}`);
    assert.ok(b.min.y < -0.004 && b.min.y > -0.01, `the heel hooks down over the board's end: ${(b.min.y * 1000).toFixed(1)} mm`);
    // (the handle behind and above the heel, not out along the sole: his hand stays behind the board's end, well
    // back from the blade, and a short arm still finishes the cut from the front rail)
    const g = scene.getObjectByName('grip_push').getWorldPosition(new THREE.Vector3());
    assert.ok(g.x < -0.15 && g.y > 0.12, `grip behind and above the heel: ${g.x.toFixed(3)}, ${g.y.toFixed(3)} m`);
    // (nothing of it below the board's top in front of the heel: only the heel hooks down, over the end)
    const body = new THREE.Box3().setFromObject(scene.getObjectByName('push_body'));
    assert.ok(body.min.y > 0, `its body clear of the board: ${body.min.y.toFixed(4)} m`);
  });
});
