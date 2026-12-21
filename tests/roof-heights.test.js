'use strict';

// The worst measured freeze (js/explore.js): every arriving real model ('kelo-real-model') threw away the
// roof height of every building, and each was then measured again with rays against the whole scene, 17-34 ms
// a ray, nearly all spent on the ground and the roads. Now a known height stays until a new one is known,
// only a building that changed is measured again, only its own meshes are tried, and a frame gives it 2 ms.
// The camera's roof code runs here as it is in the file, on real three.js objects.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');

const src = fs.readFileSync(path.join(__dirname, '../js/explore.js'), 'utf8');
const from = src.indexOf('// Camera against buildings. Each building footprint');
const to = src.indexOf('// How high the buildings stand at a point');

// A small town: a big ground, a road, and turned houses with a flat roof each, two obstacle boxes per house
function town(houses = 12) {
  const scene = new THREE.Scene(), listeners = {}, boxes = [], groups = [];
  let clock = 0, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const W = { cost: 0, rays: {}, landRays: 0, clock: () => clock, pass: ms => { clock += ms; } };
  const box = (w, h, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial());
    const cast = m.raycast;
    m.raycast = function (r, hits) { clock += W.cost; W.rays[m.name] = (W.rays[m.name] || 0) + 1; if (m.name === 'land') W.landRays++; return cast.call(this, r, hits); };
    return m;
  };
  const ground = box(1500, 1, 1500), road = box(500, 0.1, 500);
  ground.name = road.name = 'land'; ground.position.y = -0.5;
  scene.add(ground, road);
  for (let i = 0; i < houses; i++) {
    const g = new THREE.Group(), x = (i % 4) * 30 - 45, z = Math.floor(i / 4) * 30 - 30, rot = rnd() * 3, h = 4 + rnd() * 8;
    const m = box(10, h, 6); m.position.y = h / 2; m.name = 'house' + i;
    g.add(m); g.position.set(x, 0, z); g.rotation.y = rot;
    scene.add(g); groups.push(g);
    boxes.push({ x, z, hw: 5, hd: 3, rot, r: 6, house: i }, { x: x + 0.5, z, hw: 0.3, hd: 0.3, rot, r: 0.5, house: i });
  }
  scene.updateMatrixWorld(true);
  const api = new Function('THREE', 'scene', 'camera', 'document', 'performance', 'getAnalyticalGroundHeight', 'terrainGroundMesh', 'exploreWallBoxes',
    src.slice(from, to) + '; return { near: exploreNearBuildings, roof: exploreRoofOf, known: b => exploreRoofs.get(b) };')(
    THREE, scene, new THREE.PerspectiveCamera(), { addEventListener: (k, f) => (listeners[k] = listeners[k] || []).push(f) },
    { now: () => clock }, () => 0, ground, () => boxes);
  const frame = () => { const t = clock; api.near(new THREE.Vector3(0, 0, 0), 30); const spent = clock - t; clock += 16; return spent; };
  const arrives = () => (listeners['kelo-real-model'] || []).forEach(f => f({ detail: { file: 'items/mug.glb' } }));
  const settle = (n = 400) => { for (let i = 0; i < n; i++) frame(); };
  return { ...W, W, scene, boxes, groups, api, frame, arrives, settle, box };
}

// The height as main measured it: rays against the whole scene
function wholeScene(scene, b) {
  const ray = new THREE.Raycaster();
  let h = 3;
  for (const [u, v] of [[0, 0], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]]) {
    const cs = Math.cos(b.rot), sn = Math.sin(b.rot), lx = u * b.hw, lz = v * b.hd;
    ray.set(new THREE.Vector3(b.x + lx * cs + lz * sn, 40, b.z - lx * sn + lz * cs), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(scene.children, true).find(x => x.object.name !== 'land');
    if (hit) h = Math.max(h, Math.min(24, hit.point.y));
  }
  return h;
}

describe('roof heights for the camera', () => {
  it('are the same as rays against the whole scene give, without a ray at the ground or the roads', () => {
    const T = town();
    T.settle();
    const rays = T.W.landRays;
    for (const b of T.boxes) assert.ok(Math.abs(T.api.known(b) - wholeScene(T.scene, b)) < 1e-6, `house ${b.house}: ${T.api.known(b)}`);
    assert.equal(rays, 0, 'no ray is spent on land');
  });

  it('stay known when a model arrives somewhere: nothing is measured again', () => {
    const T = town();
    T.settle();
    const before = T.boxes.map(b => T.api.known(b));
    T.W.rays = {};
    T.arrives();
    assert.deepEqual(T.boxes.map(b => T.api.known(b)), before, 'every height is still known right after the event');
    T.settle();
    assert.deepEqual(T.boxes.map(b => T.api.known(b)), before);
    assert.deepEqual(T.W.rays, {}, 'and no ray was cast');
  });

  it('a building whose model is replaced is measured again, and only that one; its old height counts meanwhile', () => {
    const T = town();
    T.settle();
    const mine = T.boxes.filter(b => b.house === 5), old = mine.map(b => T.api.known(b));
    T.W.rays = {};
    const g = T.groups[5], tall = T.box(10, 15, 6);
    tall.position.y = 7.5; tall.name = 'house5';
    g.remove(g.children[0]); g.add(tall);     // (its matrixWorld is not worked out yet, as in the game)
    let seen = [];
    for (let i = 0; i < 400; i++) { T.frame(); seen.push(T.api.known(mine[0])); T.arrives(); }
    assert.ok(seen.every(h => h === old[0] || Math.abs(h - 15) < 1e-6), 'never unknown on the way');
    mine.forEach(b => assert.ok(Math.abs(T.api.known(b) - 15) < 1e-6, `now ${T.api.known(b)}`));
    // (a turned neighbour 30 m off is out of its reach)
    assert.deepEqual(Object.keys(T.W.rays), ['house5']);
  });

  it('take about 2 ms of a frame at most, however slow a ray is, and are all known in the end', () => {
    const T = town();
    T.W.cost = 0.5;
    let worst = 0;
    for (let i = 0; i < 600; i++) { if (i % 50 === 0) T.arrives(); worst = Math.max(worst, T.frame()); }
    assert.ok(worst <= 2.5 + 1e-9, `worst frame ${worst} ms`);
    T.boxes.forEach(b => assert.ok(T.api.known(b) > 3.9));
  });

  it('something that keeps moving is no roof and does not set off measuring', () => {
    const T = town();
    const car = new THREE.Group(), body = T.box(4, 9, 4);
    body.name = 'car'; body.position.y = 9; car.add(body); T.scene.add(car);
    for (let i = 0; i < 300; i++) { car.position.set(-45 + i * 0.3, 0, -30); T.scene.updateMatrixWorld(true); T.frame(); }
    T.W.rays = {};
    for (let i = 0; i < 300; i++) { car.position.x -= 0.3; T.scene.updateMatrixWorld(true); T.frame(); }
    assert.deepEqual(T.W.rays, {});
  });
});
