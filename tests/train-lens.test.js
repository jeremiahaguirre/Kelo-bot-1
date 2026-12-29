'use strict';
// BUG-668: on the train the lens is in the car with him; it goes in and out by the open door; leaving a room of LA it goes out after him.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
class V { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(o) { return this.set(o.x, o.y, o.z); } }
const L = read('latrip.js'), car = { len: 35.8, w: 4.64, floor: 1.76, inside: 3.5, doorX: 10.4 };
const ctx = vm.createContext({ THREE: { Vector3: V }, LA_CAR: car, laTrip: {}, Math });
vm.runInContext(cut(L, 'const LA_DOOR_FOOT', '// The whole ride the lens') + cut(L, 'const LA_RIDE_CAM', 'function laRideCamFrame') + '\nglobalThis.want = laRideCamWant; globalThis.spot = laRideSpot;', ctx);

const inCar = p => Math.abs(p.z) < car.w / 2 - 0.2 && p.y > car.floor + 0.3 && p.y < car.floor + car.inside - 0.1;
const cases = [];
for (const dir of [1, -1]) for (const seatSide of [1, -1]) for (const side of [1, -1]) cases.push({ dir, seatSide, side });
const at = (c, cam) => { const door = c.dir * car.doorX, seat = { x: c.dir * 12.7, z: c.seatSide * 1.06, dir: c.dir, side: c.seatSide }; ctx.laTrip.cam = cam; ctx.laTrip.camAt = { car: 0, door, side: c.side, seat }; return { door, seat }; };

test('seated: the lens is inside the car, behind him, at every seat by a door', () => {
  for (const c of cases) { const { seat } = at(c, 'ride'), p = new V(), t = new V(); ctx.want(new V(seat.x, car.floor, seat.z), p, t); assert.ok(inCar(p), JSON.stringify(p)); assert.ok((p.x - seat.x) * c.dir < -1); }
});

test('in and out: the lens passes the wall only through the open door, and never back out as he steps to his seat', () => {
  for (const c of cases) for (const cam of ['board', 'alight']) {
    const { door, seat } = at(c, cam), gap = seat.x + c.dir * 0.82, way = [[door, c.side * 3.3], [door, 0], [gap, 0], [gap, seat.z]];
    if (cam === 'alight') { way.reverse(); way.push([door + 6, c.side * 3.3]); }
    if (cam === 'board' && c.seatSide !== c.side) continue;   // (he sits on the side he got in by: js/latrip.js laPickDoorAndSeat)
    const p = new V(), t = new V(); let inside = false;
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 40; k++) {
      const f = k / 40, him = new V(way[i - 1][0] + (way[i][0] - way[i - 1][0]) * f, car.floor, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * f);
      ctx.want(him, p, t);
      if (Math.abs(Math.abs(p.z) - car.w / 2) < 0.3) assert.ok(Math.abs(p.x - door) < 0.8, `${cam} ${JSON.stringify(c)} through the wall at ${p.x - door}`);
      if (cam === 'board') { if (inside) assert.ok(inCar(p), 'out again'); inside = inside || inCar(p); }
      assert.ok(Math.hypot(p.x - him.x, p.z - him.z) > 1.4, `${cam} ${JSON.stringify(c)} on top of him`);
    }
    if (cam === 'board') assert.ok(inside);
  }
});

test('he leaves a room of LA: the lens goes along his steps to the door, then the usual view goes on', () => {
  const F = read('followcam.js'), c2 = vm.createContext({ Math, FCAM_UP: 0.3, fcamTownRoom: () => null, laTrip: { room: { id: 'shop' } } });
  vm.runInContext(cut(F, 'const FCAM_LEAVE_S', '// One step of the lens.') + '\nglobalThis.step = fcamLeaveStep;', c2);
  const trail = []; for (let x = 0; x <= 8; x += 0.25) trail.push({ x, y: 1, z: 0 });
  const v = { trail, p: { x: 4, y: 1, z: 0 } }, S = { x: 8, y: 1, z: 0 };
  assert.equal(c2.step(v, S, 0.03), null);
  c2.laTrip.room = null; for (let z = 0.25; z <= 3; z += 0.25) trail.push({ x: 8, y: 1, z });
  S.z = 3; const g = c2.step(v, { x: 8, y: 1, z: 0 }, 0.03); assert.ok(g && g.z === 0 && g.x > 4 && g.x < 6);
  let n = 0; for (; n < 100; n++) { const q = c2.step(v, S, 0.03); if (!q) break; assert.ok(q.z === 0 || q.x === 8, 'off his steps'); v.p = q; }
  assert.ok(n < 60 && v.p.x > 7, `${n} ${v.p.x}`);
});
