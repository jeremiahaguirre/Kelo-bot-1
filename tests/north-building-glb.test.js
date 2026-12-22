'use strict';

// The north building's Blender model (assets/models/workshop/north_building.glb, tools/blender/workshop/
// north_building.py): measured against the game's own layout (1.6 units to the metre). The walls and their door
// openings, the decks open over the shaft and the stairwell, the columns, the 20 t lift's named parts and car,
// the stair; and the colliders the game takes from the model's "_solid" pieces (js/workshopnorth.js
// northGlbColliders) against the drawn building's.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const ROOT = path.join(__dirname, '..');
const U = 1.6, EPS = 0.05;   // units (3 cm)

async function load() {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/workshop/north_building.glb'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const g = await new Promise((res, rej) => new GLTFLoader().parse(ab, '', res, rej));
  g.scene.updateMatrixWorld(true);
  const box = n => { const b = new THREE.Box3().setFromObject(n); return { minX: b.min.x * U, maxX: b.max.x * U, minY: b.min.y * U, maxY: b.max.y * U, minZ: b.min.z * U, maxZ: b.max.z * U }; };
  return { THREE, scene: g.scene, box };
}

describe('north building Blender model', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify({ B: NORTH_BUILDING, car: northLiftCar(), G: northStairGeom(), cols: northBuildingColumns(), decks: northDeckPanels(), walls: northWallSpec(), colliders: northGlbColliders.toString() })`));
  const { B, car, G } = r;
  let M;
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= EPS, `${what}: ${a.toFixed(3)} vs ${b.toFixed(3)}`);

  it('is the building: 26.5 x 40 units of walls, 26.4 high, standing on the pad', async () => {
    M = await load();
    const all = M.box(M.scene);
    near(all.minY, 0, 'base');
    near(all.maxY, B.h, 'eaves');
    near(all.minX, -B.w / 2 - 0.08, 'west face'); near(all.maxX, B.w / 2 + 0.08, 'east face');
    near(all.minZ, B.bay.z0 - 0.08, 'north face of the bay at the back'); near(all.maxZ, B.d / 2 + 0.08, 'south face');
  });

  it('its walls leave the south door and the dock door open at their real sizes', async () => {
    M = M || await load();
    const low = M.scene.children.filter(n => /^walls_.*_solid$/.test(n.name)).map(n => ({ n: n.name, ...M.box(n) }));
    const SD = B.doors.south, DK = B.doors.dock;
    const front = low.filter(b => /^walls_front/.test(b.n)), east = low.filter(b => /^walls_east/.test(b.n));
    assert.ok(!front.some(b => b.maxX > SD.x - SD.w / 2 + EPS && b.minX < SD.x + SD.w / 2 - EPS), 'south door open');
    near(Math.min(...front.filter(b => b.minX > SD.x).map(b => b.minX)) - Math.max(...front.filter(b => b.maxX < SD.x).map(b => b.maxX)), SD.w, 'south door width');
    assert.ok(!east.some(b => b.maxZ > DK.z - DK.w / 2 + EPS && b.minZ < DK.z + DK.w / 2 - EPS), 'dock door open');
    const over = M.scene.children.filter(n => /^walls_front__up/.test(n.name)).map(M.box).filter(b => b.minX < SD.x && b.maxX > SD.x);
    near(Math.min(...over.map(b => b.minY)), SD.h, 'south door head');
  });

  it('decks for floors 2-4 open over the lift shaft and the stairwell; the columns where the game has them', async () => {
    M = M || await load();
    [2, 3, 4].forEach(f => {
      const d = M.box(M.scene.getObjectByName(`deck${f}__slab`));
      near(d.maxY, B.floors[f - 1], `deck ${f} top`); near(d.minY, B.floors[f - 1] - 0.3, `deck ${f} underside`);
    });
    const meshes = []; M.scene.getObjectByName('deck2__slab').traverse(o => { if (o.isMesh) meshes.push(o); });
    // no deck triangle over the middle of the shaft or of the stair's flights
    const ray = (x, z) => { const rc = new M.THREE.Raycaster(new M.THREE.Vector3(x / U, 100, z / U), new M.THREE.Vector3(0, -1, 0)); return rc.intersectObjects(meshes, true).length; };
    assert.equal(ray(B.lift.x, B.lift.z), 0, 'over the shaft');
    assert.equal(ray(G.westX, (G.z0 + G.landZ) / 2), 0, 'over the stair');
    assert.ok(ray(G.westX, (G.landZ + G.z1) / 2) > 0, 'the stair landing is deck');
    assert.ok(ray(4.65, 0) > 0, 'the floor');
    const cols = M.scene.children.filter(n => /^frame__col\d+_solid$/.test(n.name)).map(M.box);
    assert.equal(cols.length, r.cols.length);
    r.cols.forEach(([x, z]) => assert.ok(cols.some(c => Math.abs((c.minX + c.maxX) / 2 - x) < EPS && Math.abs((c.minZ + c.maxZ) / 2 - z) < EPS && Math.abs(c.maxX - c.minX - 0.36) < EPS), `column ${x},${z}`));
  });

  it('the 20 t lift: shaft walls, rails, drive, counterweight, and the car (3.75 x 4.5 m, 2.5 m clear) as named parts', async () => {
    M = M || await load();
    ['lift__shaft_wall_n_solid', 'lift__shaft_wall_s_solid', 'lift__rail_n', 'lift__rail_s', 'lift__drive', 'lift__counterweight', 'lift_car', 'lift_car_platform', 'lift_car_posts', 'lift_car_roof']
      .forEach(n => assert.ok(M.scene.getObjectByName(n), n));
    const L = B.lift, n = M.box(M.scene.getObjectByName('lift__shaft_wall_n_solid')), s = M.box(M.scene.getObjectByName('lift__shaft_wall_s_solid'));
    near(n.maxZ, L.z - L.d / 2, 'north wall face'); near(s.minZ, L.z + L.d / 2, 'south wall face');
    near(n.maxY, B.floors[3] + 4.0 + 0.12, 'shaft top');
    const p = M.box(M.scene.getObjectByName('lift_car_platform'));
    near(p.maxX - p.minX, car.w, 'car depth'); near(p.maxZ - p.minZ, car.d, 'car width');
    near(car.w / U, 3.75, 'car 3.75 m deep'); near(car.d / U, 4.5, 'car 4.5 m wide');
    const roof = M.box(M.scene.getObjectByName('lift_car_roof'));
    near(roof.minY - p.maxY, L.carH * U, 'clear height');
    // (at floor 4 its roof stays under the drive: at 3.0 m it stood 0.84 units in it)
    assert.ok(B.floors[3] - B.floors[0] + roof.maxY < M.box(M.scene.getObjectByName('lift__drive')).minY, 'under the drive at floor 4');
    near((p.minX + p.maxX) / 2, car.cx, 'car centre'); near((p.minZ + p.maxZ) / 2, L.z, 'car centre z');
  });

  it('the stair: its flights and half landings fill the stairwell, from floor 1 to floor 4', async () => {
    M = M || await load();
    const f = M.box(M.scene.getObjectByName('stair__flights_solid'));
    near(f.minX, G.x0, 'west'); near(f.maxX, G.x1, 'east'); near(f.minZ, G.z0, 'north'); near(f.maxZ, G.landZ, 'landing edge');
    near(f.minY, B.floors[0], 'from floor 1'); near(f.maxY, B.floors[3] - G.storeys[2].riser, 'to the last tread under floor 4');
  });

  it("the game's colliders from the model's bounds match the drawn building's walls, shaft, columns and stair", async () => {
    M = M || await load();
    const fn = new Function('THREE', `return (${r.colliders})`)(M.THREE);
    const cols = fn(M.scene).filter(c => c.y0 < 0.5);
    const hx = B.w / 2, hz = B.d / 2, inside = (c, x, z) => Math.abs(x - c.x) <= c.hw + 1e-6 && Math.abs(z - c.z) <= c.hd + 1e-6;
    // the walls: closed all round except the two doors
    for (let x = -hx + 0.3; x < hx - 0.3; x += 0.25) {
      const e = Math.abs(x - B.doors.south.x) - B.doors.south.w / 2, open = e < 0;
      if (Math.abs(e) > 0.1) assert.equal(cols.some(c => inside(c, x, hz)), !open, `south wall at x ${x.toFixed(2)}`);
      const eb = Math.abs(x - B.doors.bay.x) - B.doors.bay.w / 2;
      if (Math.abs(eb) > 0.1) assert.equal(cols.some(c => inside(c, x, -hz)), eb > 0, `north wall at x ${x.toFixed(2)}, open only at the bay's door`);
    }
    for (let z = -hz + 0.3; z < hz - 0.3; z += 0.25) {
      const e = Math.abs(z - B.doors.dock.z) - B.doors.dock.w / 2, open = e < 0;
      if (Math.abs(e) > 0.1) assert.equal(cols.some(c => inside(c, hx, z)), !open, `east wall at z ${z.toFixed(2)}`);
      assert.ok(cols.some(c => inside(c, -hx, z)), `west wall at z ${z.toFixed(2)}`);
    }
    // the VS-3's bay: closed all round but its own door on the east side
    const Y = B.bay;
    for (let x = Y.x0 + 0.3; x < Y.x1 - 0.3; x += 0.25) assert.ok(cols.some(c => inside(c, x, Y.z0)), `bay back wall at x ${x.toFixed(2)}`);
    for (let z = Y.z0 + 0.3; z < Y.z1 - 0.3; z += 0.25) {
      const e = Math.abs(z - Y.dock.z) - Y.dock.w / 2;
      if (Math.abs(e) > 0.1) assert.equal(cols.some(c => inside(c, Y.x1, z)), e > 0, `bay east wall at z ${z.toFixed(2)}`);
      assert.ok(cols.some(c => inside(c, Y.x0, z)), `bay west wall at z ${z.toFixed(2)}`);
    }
    const L = B.lift;
    assert.ok(cols.some(c => /shaft_wall_n/.test(c.piece) && inside(c, L.x, L.z - L.d / 2 - 0.1)));
    assert.ok(cols.some(c => /shaft_wall_s/.test(c.piece) && inside(c, L.x, L.z + L.d / 2 + 0.1)));
    r.cols.forEach(([x, z]) => assert.ok(cols.some(c => /col/.test(c.piece) && inside(c, x, z)), `column ${x},${z}`));
    assert.ok(cols.some(c => /stair/.test(c.piece) && inside(c, G.westX, (G.z0 + G.landZ) / 2)));
    // and none blocks the main aisle, the lift aisle, the stair's landing or its door spot
    B.aisles.forEach(a => assert.ok(!cols.some(c => inside(c, a.x, a.z)), `aisle ${a.key}`));
    assert.ok(!cols.some(c => inside(c, G.door.x, G.door.z) || inside(c, G.westX, (G.landZ + G.z1) / 2)), 'stair landing and door spot');
  });

  it('with the model in, the drawn walls are hidden but every door still has its curtain (they vanished with the walls)', async () => {
    M = M || await load();
    const { ctx, run } = require('./north-real').loadReal();
    ctx.__sc = M.scene;
    const q = JSON.parse(run(`(() => {
      const g = wnBuilt.north;
      northApplyGlb(g, __sc);
      const doors = WS_DOOR_LIST.filter(d => /^NORTH BUILDING/.test(d.name)).map(d => { let v = true; for (let o = d.part; o; o = o.parent) v = v && o.visible; return [d.name, v]; });
      let walls = 0; g.traverse(o => { if (o.isMesh && o.visible && (o.parent === g || o.parent === g.userData.bay) && [g.userData.shellMats.front, g.userData.shellMats.bay_back].includes(o.material)) walls++; });
      const cols = worldObstacles.filter(o => o.northShell).length, mills = worldObstacles.filter(o => o.northBuilding && /Haas|GM-2/.test(o.flWhat || '')).length;
      return JSON.stringify({ glb: Boolean(g.userData.glb), doors, walls, cols, mills });
    })()`));
    assert.ok(q.glb);
    assert.equal(q.doors.length, 4);
    q.doors.forEach(([n, v]) => assert.ok(v, `${n}: its curtain is drawn`));
    assert.equal(q.walls, 0);
    assert.ok(q.cols > 10);
    assert.equal(q.mills, 3, 'the three mills still stand in the world once the shell is the model');
  });
});
