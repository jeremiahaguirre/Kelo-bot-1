'use strict';
// The view close to him, the lamps of LA's big halls, the valley's winter snow and what the walls of more rooms hide.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const THREE = { ...require('three') };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const part = (src, from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return src.slice(i, j); };

describe('Close to him the view grows wider, not his head bigger', () => {
  const src = read('followcam.js'), ctx = vm.createContext({ THREE, Math });
  vm.runInContext(part(src, 'const FCAM_HEAD =', '// The view\'s width:') + '; const FCAM_FOV_IN = 56;', ctx);
  const share = d => vm.runInContext(`FCAM_HEAD_H / (2 * ${d} * Math.tan(Math.max(FCAM_FOV_IN, fcamFovFor(${d})) * Math.PI / 360))`, ctx);
  it('his head stays under a third of the picture down to 2 u, and the usual seat keeps its width', () => {
    for (let d = 2; d < 8; d += 0.1) assert.ok(share(d) < 1 / 3, `${d.toFixed(1)} u: ${share(d).toFixed(2)}`);
    assert.ok(vm.runInContext('fcamFovFor(3.7)', ctx) < 56);
    assert.ok(vm.runInContext('fcamFovFor(0.2)', ctx) <= 80);
  });
});

describe('The station hall after dark', () => {
  const src = read('lashops.js');
  const make = () => {
    const ctx = vm.createContext({ Math, THREE, LA_ORIGIN: { x: 1000, z: 0 }, LA_HALL_Y: 0.3, dark: 1, skyDarkness: () => ctx.dark, camera: { position: new THREE.Vector3(1010, 3, 10) }, indoorTrip: { active: true, pos: { x: 1010, y: 0, z: 10 } }, laTrip: { room: null, shot: null },
      laWorld: { station: { hall: { x0: 0, x1: 30, z0: 0, z1: 40, h: 12.4 } }, roomLight: { intensity: 0, color: new THREE.Color(0xfff1dc), position: new THREE.Vector3() } } });
    vm.runInContext(part(src, 'const LA_HALL_LAMP =', '// A building\'s inside'), ctx);
    ctx.run = (n = 200) => { let most = 0; for (let i = 0; i < n; i++) { const a = ctx.laWorld.roomLight.intensity; vm.runInContext('laHallLightFrame(0, 1 / 60)', ctx); most = Math.max(most, Math.abs(ctx.laWorld.roomLight.intensity - a)); } return most; };
    return ctx;
  };
  it('is warm there, and a room that takes the light has it in its own colour at once', () => {
    const c = make(), L = c.laWorld.roomLight; c.run(300); assert.equal(L.color.getHex(), 0xffa860);
    c.laTrip.room = {}; c.run(1); assert.equal(L.color.getHex(), 0xfff1dc);
  });
  it('is lit by LA\'s one room light under its ceiling, coming up slowly, and dark by day', () => {
    const c = make(), step = c.run(), L = c.laWorld.roomLight;
    assert.ok(L.intensity > 40, String(L.intensity)); assert.ok(step < 3, `a step of ${step}`);
    assert.ok(L.position.y > 9 && L.position.y < 12.7);
    c.dark = 0; c.run(600); assert.ok(L.intensity < 0.1);
  });
  it('stands in the row of the chandeliers, wherever he is in the hall or on the upper floor, and slides along it', () => {
    const c = make(), L = c.laWorld.roomLight; c.laWorld.station.hall.lamps = [{ x: 15, y: 12, z: 8 }, { x: 15, y: 14, z: 20 }, { x: 15, y: 16, z: 32 }];
    for (const [z, y] of [[2, 0], [38, 0], [20, 0], [3, 9]]) { c.indoorTrip.pos.z = z; c.indoorTrip.pos.y = y; const from = L.position.clone(); let most = 0; for (let i = 0; i < 400; i++) { const was = L.position.clone(); c.run(1); if (from.lengthSq()) most = Math.max(most, was.distanceTo(L.position)); } assert.ok(most < 1, `a jump of ${most}`);
      assert.ok(Math.abs(L.position.x - 15) < 0.05 && L.position.z > 13.9 && L.position.z < 26.1, `${z}: ${L.position.toArray()}`); assert.ok(Math.abs(L.position.y - (14 + (L.position.z - 20) / 6)) < 0.05, 'at their height'); }
  });
  it('leaves the light to a room he goes into, and goes down with the distance', () => {
    const c = make(); c.run(); c.laTrip.room = {}; c.laWorld.roomLight.intensity = 90; c.run(5);
    assert.equal(c.laWorld.roomLight.intensity, 90);
    const d = make(); d.indoorTrip.pos.x = 1000 + 30 + 79; d.camera.position.x = d.indoorTrip.pos.x + 5; d.run(600);
    assert.ok(d.laWorld.roomLight.intensity < 3);
  });
  it('a room\'s light comes up over a second as he goes in, from wherever it was, and goes down again (BUG-178)', () => {
    const c = make(), L = c.laWorld.roomLight; c.run(); assert.ok(L.intensity > 40);
    let far = 0; const go = (want, n) => { vm.runInContext(`laRoomWant = { ...${JSON.stringify(want)}, last: laWorld.roomLight.intensity }`, c); let most = 0; for (let i = 0; i < n; i++) { const a = L.intensity, x = L.position.x; c.run(1); most = Math.max(most, Math.abs(L.intensity - a)); if (Math.abs(L.position.x - x) > 1) far = Math.max(far, a); } return most; };
    c.laTrip.room = { id: 'x' };
    assert.ok(go({ x: 300, y: 4, z: 20, power: 30 }, 400) < 0.06 * vm.runInContext('LA_HALL_LAMP.power', c), 'a sixteenth of its strength a frame at most'); assert.equal(L.intensity, 30); assert.ok(Math.abs(L.position.x - 300) < 0.2); assert.ok(far < 0.3, `moved while it shone ${far}`);
    c.laTrip.room = null; c.dark = 0; assert.ok(go({ power: 0 }, 300) < 2); assert.ok(L.intensity < 0.1);
  });
  it('no new light in LA for it', () => { assert.equal((src.match(/new THREE\.(Point|Spot|Directional)Light/g) || []).length, 2); });
});

describe('Winter past the town', () => {
  it('the snow comes and goes over seconds, and lies at once when the game starts in winter', () => {
    const src = read('seasons.js');
    const ctx = vm.createContext({ Math, SEASON_SNOW: { value: 0 }, season: 'Winter', currentSeason: () => ctx.season });
    vm.runInContext(part(src, 'const SEASON_SNOW_S =', '// --- How the valley looks'), ctx);
    const step = n => { for (let i = 0; i < n; i++) vm.runInContext('seasonSnowStep(1 / 30)', ctx); return ctx.SEASON_SNOW.value; };
    assert.equal(step(1), 1);
    ctx.season = 'Spring'; const a = step(1); assert.ok(a > 0.99 && a < 1); assert.equal(step(300), 0);
  });
});

describe('What the walls of more rooms hide (js/roomsight.js)', () => {
  const ctx = vm.createContext({ THREE, window: {}, fcamFades: new Map(), fcamMeshes: new Map(), console, LA_CURB: 0.24, Math });
  vm.runInContext(read('roomsight.js'), ctx);
  it('an LA shop turned any quarter: three walls solid, the glass front all open', () => {
    for (let q = 0; q < 4; q++) {
      const group = new THREE.Group(); group.name = 'la-shop-t'; group.position.set(12000, 0, 50); group.rotation.y = q * Math.PI / 2; group.updateMatrixWorld(true);
      ctx.laWorld = { roofs: [{ group, Wd: 20, D: 14, shellH: 7 }] };
      const r = vm.runInContext('sightRooms()', ctx).find(r => r.key === 'la:la-shop-t'), sides = r.open.filter(o => o.axis !== 'y');
      assert.equal(sides.length, 1, `turn ${q}`);
      const out = new THREE.Vector3(0, 0, 1).applyQuaternion(group.quaternion);
      assert.ok(new THREE.Vector3(...sides[0].out).distanceTo(out) < 1e-6, `turn ${q}: open toward ${sides[0].out}`);
    }
  });
  it('a room of glass is open all round; its floor, its solid walls and, while it is on, its roof hide things', () => {
    let roof = true; const box = { x0: 0, x1: 20, y0: 50, y1: 55, z0: 0, z1: 12 };
    ctx.laWorld = { roofs: [], glassRooms: [{ key: 'glass', box, walls: [{ axis: 'x', at: 0, a: 0, b: 20, y0: 50, y1: 55, holes: [[8, 12, 50, 55]] }], lid: () => roof }] };
    const cam = new THREE.PerspectiveCamera(90, 1, 0.1, 500), see = (x, y, z) => { cam.position.set(10, 52, 6); cam.lookAt(x, y, z); cam.updateMatrixWorld(); const f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); ctx.cam = cam; ctx.f = f; vm.runInContext('sight.rooms = null; sightFrame(cam, f, 1e6)', ctx); assert.ok(vm.runInContext('sight.on', ctx)); return vm.runInContext(`sightBall(${x}, ${y}, ${z}, 1)`, ctx); };
    assert.ok(see(80, 50, 6) && see(10, 45, 60) && see(10, 52, -40), 'through the glass and the door');
    assert.ok(!see(12, 10, 8), 'straight below the floor'); assert.ok(!see(-20, 52, -40), 'behind the solid wall');
    assert.ok(!see(10, 90, 8), 'over the roof'); roof = false; assert.ok(see(10, 90, 8), 'the roof taken off');
    ctx.laWorld = null;
  });
  it('a lift\'s shaft through its floor: what rides in the car is in sight from the car, the storey under the floor is not', () => {
    const box = { x0: 0, x1: 20, y0: 50, y1: 55, z0: 0, z1: 12 }, cam = new THREE.PerspectiveCamera(70, 1.6, 0.1, 500);
    for (const [wells, body] of [[[{ x0: 8.5, x1: 11.5, z0: 4.6, z1: 7.4 }], true], [[], false]]) {
      ctx.laWorld = { roofs: [], glassRooms: [{ key: 'glass', box, wells, walls: [], lid: () => true }] };
      cam.position.set(11, 50.3, 7); cam.lookAt(10, 47.5, 6); cam.updateMatrixWorld(); ctx.cam = cam; ctx.f = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      vm.runInContext('sight.rooms = null; sightFrame(cam, f, 1e6)', ctx); assert.ok(vm.runInContext('sight.on', ctx));
      assert.equal(vm.runInContext('sightBall(10, 48, 6, 0.4)', ctx), body, 'his body in the car, 2 u below the floor');
      assert.equal(vm.runInContext('sightBall(19, 49, 6, 0.4)', ctx), false, 'a thing beside the shaft');
    }
    ctx.laWorld = null;
  });
  it('a building with a basement is open downward too', () => {
    const r = vm.runInContext(`sightRoom({ x0: 0, x1: 8, y0: 0, y1: 5, z0: 0, z1: 6, down: true }, [])`, ctx), y = r.open.filter(o => o.axis === 'y').map(o => o.out[1]).sort();
    assert.deepEqual([...y], [-1, 1]);
  });
});
