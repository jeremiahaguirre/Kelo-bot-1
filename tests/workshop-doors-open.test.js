'use strict';

// Jeremiah: "make sure the garage door, hanger doors, and regular doors open and close" and "The Bay doors and
// garage doors open via sensor". A measuring test of js/workshopbuilding.js wsDoorAdd/wsDoorTick on the real
// buildings (real three.js): every door of the Workshop, its wing, the hangar, the north building, the garage hall
// and the big hangar starts closed; each roll-up door is open over Kelo's head (1.95 m, antenna included: 3.12
// units) when he walks through it at his indoor pace, and over a vehicle as tall as the door allows when its nose
// reaches the door; it closes again after; it stays shut for a passer-by and a parked vehicle, and open over a
// vehicle stopped in the doorway, but not over one parked nose-out just in front of it; a walk or a drive that
// sets off next to a door opens it at once, and he waits for it to be high enough; a man-door's leaf never touches him walking in or out (his shoulders 0.425 m
// apart: 0.34 units each side of his centre); the hangar's front door is see-through while he is inside and the
// camera is out in front. Doors are stepped by the clock as the game's frame loop does (16 ms frames).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const KELO_TOP = 1.95 * 1.6, KELO_HALF = 0.425 / 2 * 1.6;

const HELPERS = `
  globalThis.__t = 0;
  keloGroup = new THREE.Group();
  scene.add(keloGroup);
  scene.updateMatrixWorld(true);
  // a point by a door: along its wall from its centre, across it (positive outside), y above its sill
  globalThis.doorPt = (d, along, across, y = 0.12) => {
    const a = d.c + along, n = d.p + across * d.out, v = new THREE.Vector3();
    if (d.along === 'x') v.set(a, y, n); else v.set(n, y, a);
    return d.host.localToWorld(v);
  };
  globalThis.resetDoors = () => {
    WS_DOOR_LIST.forEach(d => { d.open = 0; d.want = 0; d.seenAt = -1e9; d.byKelo = false; wsDoorPose(d); });
    delete keloGroup.userData.wsDoorP;
    Object.keys(vehicleMeshes).forEach(k => { scene.remove(vehicleMeshes[k]); delete vehicleMeshes[k]; });
    wsDoorRoute = null;
    __t += 10000; __setNow(__t); wsDoorClock.last = 0; wsDoorTick(__t);
  };
  globalThis.place = (obj, p) => { obj.position.copy(p); obj.updateMatrixWorld(true); };
  globalThis.step = (ms = 16) => { __t += ms; __setNow(__t); wsDoorTick(__t); };
  globalThis.truck = (w, h, len) => {
    const g = new THREE.BoxGeometry(w, h, len); g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    vehicleMeshes.__truck = m; scene.add(m); return m;
  };
  // the leaf's line on the floor (hinge to latch edge), in world x/z
  globalThis.leafSeg = d => {
    d.part.updateMatrixWorld(true);
    const a = d.part.localToWorld(new THREE.Vector3(0, 0, 0)), b = d.part.localToWorld(new THREE.Vector3(d.w * 0.95, 0, 0));
    return [a.x, a.z, b.x, b.z];
  };
  globalThis.segDist = (px, pz, s) => {
    const [ax, az, bx, bz] = s, vx = bx - ax, vz = bz - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(px - ax - vx * t, pz - az - vz * t);
  };`;

function setup() {
  const { run } = loadReal();
  run(`buildGarageHall3D(); buildNorthHangar3D();`);
  run(HELPERS);
  return run;
}

describe('workshop doors open and close (sensor roll-up doors, man-doors at the handle)', () => {
  const run = setup();
  const doors = JSON.parse(run(`JSON.stringify(WS_DOOR_LIST.map(d => ({ name: d.name, kind: d.kind, w: d.w, h: d.h })))`));

  it('every door is there, kept out of the joined static meshes, and closed at the start', () => {
    const want = ['Workshop door 1', 'Workshop door 2', 'Workshop door 3', 'Workshop door 4', 'Workshop door 5', 'Workshop staff door',
      'Hangar big door', 'Hangar rear door'];
    for (const n of want) assert.ok(doors.some(d => d.name === n), n + ' is registered');
    assert.equal(doors.filter(d => /^GARAGE HALL/.test(d.name)).length, 6, 'garage hall: 4 front doors, the back doors of bays 1 and 2');
    assert.equal(doors.filter(d => /^HANGAR 2/.test(d.name)).length, 3, 'big hangar: front, back roll-up and back man-door');
    assert.equal(doors.filter(d => /^NORTH BUILDING/.test(d.name)).length, 4, 'north building: south and dock doors, the bay\'s two');
    const r = JSON.parse(run(`JSON.stringify(WS_DOOR_LIST.map(d => {
      let inScene = false; for (let o = d.part; o; o = o.parent) if (o === scene) inScene = true;
      return { name: d.name, inScene, clear: +wsDoorClearHeight(d).toFixed(3), rot: d.kind === 'man' ? +d.part.rotation.y.toFixed(3) : 0, lenses: d.lenses.length };
    }))`));
    for (const d of r) {
      assert.ok(d.inScene, d.name + ': its moving part is still in the scene (not baked into a static mesh)');
      assert.ok(d.clear <= 0.05, d.name + ': closed at the start (clear ' + d.clear + ')');
      assert.equal(d.rot, 0, d.name + ': leaf shut');
    }
    for (const d of r.filter(x => !/staff|-14$/.test(x.name))) assert.equal(d.lenses, 2, d.name + ': a sensor outside and inside');
  });

  for (const d of doors.filter(x => x.kind === 'roll')) {
    for (const dir of [-1, 1]) {
      it(`${d.name}: open over Kelo's head walking ${dir < 0 ? 'in' : 'out'}, closed again after`, () => {
        const r = JSON.parse(run(`JSON.stringify((() => {
          resetDoors();
          const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(d.name)});
          let across = ${-dir} * 10, atLine = null;
          const v = INDOOR_WALK_SPEED;
          while (${dir} > 0 ? across < 10 : across > -10) {
            const next = across + ${dir} * v * 0.016;
            place(keloGroup, doorPt(d, 0, next));
            step();
            if (atLine === null && Math.sign(next) !== Math.sign(across)) atLine = wsDoorClearHeight(d);
            across = next;
          }
          const passed = wsDoorClearHeight(d);
          for (let i = 0; i < (WS_DOOR.hold + 1000 * d.travel / WS_DOOR.roll + 600) / 16; i++) step();
          return { atLine, passed, after: wsDoorClearHeight(d) };
        })())`));
        assert.ok(r.atLine >= KELO_TOP + 0.1, `clear ${r.atLine.toFixed(2)} units over the floor as he passes (needs ${(KELO_TOP + 0.1).toFixed(2)})`);
        assert.ok(r.after <= 0.05, `closed again after (clear ${r.after.toFixed(2)})`);
      });
    }
    if (d.h >= 4.5) {
      it(`${d.name}: open over a vehicle ${(d.h - 0.2).toFixed(1)} units tall when its nose reaches the door`, () => {
        const r = JSON.parse(run(`JSON.stringify((() => {
          resetDoors();
          const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(d.name)});
          const len = 8, m = truck(Math.min(d.w - 0.6, 3.0), d.h - 0.2, len);
          m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2;
          let across = 18, atNose = null;
          while (across > -18) {
            const next = across - 3.0 * 0.016;
            place(m, doorPt(d, 0, next, 0.12));
            step();
            if (atNose === null && next - len / 2 <= 0) atNose = wsDoorClearHeight(d);
            across = next;
          }
          return { atNose, need: d.h - 0.2 };
        })())`));
        assert.ok(r.atNose >= r.need, `clear ${r.atNose.toFixed(2)} as the nose reaches the door (vehicle ${r.need.toFixed(2)} tall)`);
      });
    }
  }

  it('Workshop door 1 stays shut for Kelo walking past along the front and for a parked vehicle', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 1');
      let most = 0;
      for (let a = -12; a < 12; a += INDOOR_WALK_SPEED * 0.016) { place(keloGroup, doorPt(d, a, 4.0)); step(); most = Math.max(most, wsDoorClearHeight(d)); }
      place(keloGroup, doorPt(d, 0, 30)); for (let i = 0; i < 300; i++) step();
      const m = truck(2.4, 3.0, 8);
      place(m, doorPt(d, 0, 6.5)); for (let i = 0; i < 300; i++) { step(); most = Math.max(most, wsDoorClearHeight(d)); }
      return { most };
    })())`));
    assert.ok(r.most <= 0.05, `door stayed shut (most clear ${r.most.toFixed(2)})`);
  });

  it('Workshop door 1 stays open over a vehicle stopped in the doorway (the safety beam)', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 1');
      place(keloGroup, doorPt(d, 0, 40));
      const m = truck(2.4, 4.4, 8);
      for (let a = 10; a > 0; a -= 3 * 0.016) { place(m, doorPt(d, 0, a)); step(); }
      for (let i = 0; i < 1000; i++) step();   // 16 s stopped there
      return { clear: wsDoorClearHeight(d), open: d.open };
    })())`));
    assert.equal(r.open, 1, 'fully open after 16 s with the vehicle under it');
  });

  it('Workshop door 1 closes behind a vehicle parked nose-out with its tail 0.7 in front of it (its real footprint)', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 1');
      place(keloGroup, doorPt(d, 0, 40));
      const m = truck(2.4, 2.6, 8);
      m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2;
      for (let a = -4.7; a < 4.7; a += 3 * 0.016) { place(m, doorPt(d, 0, a)); step(); }
      for (let i = 0; i < (WS_DOOR.moved + WS_DOOR.hold + 1000 * d.travel / WS_DOOR.roll + 600) / 16; i++) step();
      return { clear: wsDoorClearHeight(d) };
    })())`));
    assert.ok(r.clear <= 0.05, `closed with the vehicle parked there (clear ${r.clear.toFixed(2)})`);
  });

  // (found live, 2026-12-21: after a forklift run it stood with its forks just short of the hangar's rear door, and
  // the door stayed open for good; a parked vehicle or Kelo standing in front of a door, clear of its leaf, is not
  // in its doorway)
  for (const name of ['Workshop door 1', 'Hangar rear door']) {
    it(`${name} closes with a vehicle parked 0.3 in front of it, and with Kelo standing 0.3 in front of it`, () => {
      const r = JSON.parse(run(`JSON.stringify((() => {
        const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(name)});
        const wait = (WS_DOOR.moved + WS_DOOR.hold + 1000 * d.travel / WS_DOOR.roll + 600) / 16;
        resetDoors();
        place(keloGroup, doorPt(d, 0, 40));
        const m = truck(2.4, 2.6, 8);
        m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2;
        for (let a = 12; a > 4.3; a -= 3 * 0.016) { place(m, doorPt(d, 0, a)); step(); }
        const openedV = d.open;
        for (let i = 0; i < wait; i++) step();
        const truckClear = wsDoorClearHeight(d), truckBeam = wsDoorBeamSees(d);
        resetDoors();
        for (let a = 6; a > 0.7; a -= INDOOR_WALK_SPEED * 0.016) { place(keloGroup, doorPt(d, 0.5, a)); step(); }
        const openedK = d.open;
        for (let i = 0; i < wait; i++) step();
        return { openedV, truckClear, truckBeam, openedK, keloClear: wsDoorClearHeight(d) };
      })())`));
      assert.ok(r.openedV > 0.5, `it opened for the vehicle coming (open ${r.openedV})`);
      assert.equal(r.truckBeam, false, 'the parked vehicle is not in the doorway');
      assert.ok(r.truckClear <= 0.05, `closed with the vehicle parked 0.3 in front (clear ${r.truckClear.toFixed(2)})`);
      assert.ok(r.openedK > 0.5, `it opened for Kelo coming (open ${r.openedK})`);
      assert.ok(r.keloClear <= 0.05, `closed with Kelo standing 0.3 in front (clear ${r.keloClear.toFixed(2)})`);
    });
  }

  // (Jeremiah's snow fell into the garage hall all night: its doors opened for him from up to 14 units off, whatever he did in there)
  it('BUG-422: on foot a door opens for a way that goes through it, and for no other', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { const out = {}, hall = WS_DOOR_LIST.filter(x => /^GARAGE HALL/.test(x.name)), opened = () => hall.filter(d => d.open > 0 || d.want).length;
      const go = (pts, known, sp = INDOOR_WALK_SPEED * 0.016) => { let i = 0, p = pts[0].clone(), waits = 0, most = 0, low = 99; place(keloGroup, p); step(); const T = indoorTrip; T.active = known; T.pos = p; T.path = known ? pts.slice(1).map(q => ({ x: q.x, y: q.y, z: q.z })) : null;
        while (i < pts.length - 1) { const q = pts[i + 1], L = Math.hypot(q.x - p.x, q.z - p.z); if (known && wsDoorWalkWait(T)) { waits++; if (waits > 600) break; step(); most = Math.max(most, opened()); continue; }
          if (L < sp) { p.copy(q); i++; if (known) T.path.shift(); } else { p.x += (q.x - p.x) / L * sp; p.z += (q.z - p.z) / L * sp; } place(keloGroup, p); step(); most = Math.max(most, opened());
          for (const d of hall) { const h = wsDoorLocal(d, p, {}); if (Math.abs(h.across) < 0.1 && Math.abs(h.along) < d.w / 2) low = Math.min(low, wsDoorClearHeight(d)); } }
        T.active = false; T.path = null; return { most, waits, low }; };
      const d = hall[0], b = hall[1], P = doorPt, pier = (b.c - d.c) / 2;   // (between two doors)
      for (const known of [true, false]) {
        const k = known ? 'way' : 'script'; resetDoors(); out[k + ' about'] = go(known ? [P(d, 6, -9), P(d, 6, -3), P(d, -1, -2.6), P(b, 4, -2.8), P(b, 0, -8), P(d, 0, -9), P(d, 5.5, -4), P(d, 0, -5)] : [P(d, pier, -9), P(d, pier, -2.6), P(d, 0, -2.6), P(b, 0, -2.6), P(b, 0, -9)], known);
        resetDoors(); out[k + ' out'] = go([P(d, 0, -9), P(d, 0, 6)], known); out[k + ' shut'] = (() => { for (let i = 0; i < 700; i++) step(); return opened(); })(); }
      resetDoors(); place(keloGroup, P(d, 0, -4)); step(); for (let i = 0; i < 300; i++) { place(keloGroup, P(d, Math.sin(i / 20), -4 + 0.4 * Math.sin(i / 9))); keloGroup.userData.wsDoorP && step(); } out.work = opened();
      // up to the door from outside, to go in: open by the time he is there; past it, or to a place beside it: shut
      const walk = (from, to) => { resetDoors(); const p = P(d, ...from), q = P(d, ...to); let most = 0; keloSim.walking = true; state.riding = null; state.targetPos = { x: q.x, z: q.z }; place(keloGroup, p); step();
        for (;;) { const L = Math.hypot(q.x - p.x, q.z - p.z); if (L < 0.2) break; p.x += (q.x - p.x) / L * 0.07; p.z += (q.z - p.z) / L * 0.07; currentPath = [{ x: q.x, z: q.z }]; place(keloGroup, p); step(); most = Math.max(most, opened()); } keloSim.walking = false; currentPath = []; return [d.open, most]; };
      out.up = walk([3, 14], [0, 1.6]); out.past = walk([-45, 2.5], [45, 2.5]); out.beside = walk([pier, 12], [pier, 2]);
      // out again: first to the spot inside the door, then through it
      resetDoors(); go([P(d, 2, -14), P(d, 0, -1.4)], true); out.leave = d.open;
      // standing in the opening it stays open over him
      resetDoors(); go([P(d, 0, -6), P(d, 0, 0)], true); for (let i = 0; i < 900; i++) step(); out.under = wsDoorClearHeight(d);
      // in a vehicle's seat the vehicle is seen, as before
      resetDoors(); const m = truck(2.4, 2.6, 8); m.rotation.y = d.along === 'x' ? 0 : Math.PI / 2; for (let a = -14; a < -4.5; a += 3 * 0.016) { place(m, P(d, 0, a)); step(); } out.drive = d.open; resetDoors();
      return out; })())`));
    for (const k of ['way', 'script']) { assert.equal(r[k + ' about'].most, 0, k + ': a door opened as he went about inside'); assert.equal(r[k + ' out'].most, 1, k + ': only his own door'); assert.ok(r[k + ' out'].low >= KELO_TOP, `${k}: ${r[k + ' out'].low} over him`); assert.equal(r[k + ' shut'], 0, k + ': shut after him'); }
    assert.equal(r.up[0], 1, 'up as he gets to it ' + r.up); assert.equal(r.leave, 1, 'up as he comes to go out ' + r.leave); assert.equal(r.past[1], 0, 'past it'); assert.equal(r.beside[1], 0, 'to a place beside it');
    assert.ok(r['way out'].waits <= 3, 'he waits ' + r['way out'].waits + ' frames'); assert.ok(r.under >= KELO_TOP, 'over him in the opening ' + r.under); assert.ok(r.drive > 0.5, 'for a vehicle ' + r.drive); assert.equal(r.work, 0, 'open for one at work 4 u from it');
  });

  it('a door seen at a time later than the clock (the clock set back) closes on time', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 3');
      place(keloGroup, doorPt(d, 0, 40));
      d.seenAt = __t + 100000; d.want = 1; d.open = 1; wsDoorPose(d);
      for (let i = 0; i < (WS_DOOR.hold + 1000 * d.travel / WS_DOOR.roll + 600) / 16; i++) step();
      return { clear: wsDoorClearHeight(d) };
    })())`));
    assert.ok(r.clear <= 0.05, `closed (clear ${r.clear.toFixed(2)})`);
  });

  // (found walking him into the north building on the game's own route: he sets off 1.6 from its door, and a
  // 4.9-unit door can't be over his head by the time he is under it)
  it('NORTH BUILDING front door: Kelo setting off 1.6 from it opens it at once and waits until it is over his head', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => /^NORTH BUILDING/.test(x.name) && /front/.test(x.name));
      const trip = { pos: doorPt(d, 0, 1.6), path: [doorPt(d, 0, 0.6), doorPt(d, 0, -1.6)], doorWait: 0 };
      place(keloGroup, trip.pos);
      let waited = 0, atLine = null, across = 1.6;
      for (let i = 0; i < 600 && trip.path.length; i++) {
        step();
        if (wsDoorWalkWait(trip)) { waited += 16; continue; }
        // (his walk, as updateIndoorTrip moves him: INDOOR_WALK_SPEED toward the next point)
        const p = trip.path[0], dx = p.x - trip.pos.x, dz = p.z - trip.pos.z, h = Math.hypot(dx, dz), mv = INDOOR_WALK_SPEED * 0.016;
        if (h <= mv) { trip.pos = p; trip.path.shift(); } else trip.pos = new THREE.Vector3(trip.pos.x + dx / h * mv, trip.pos.y, trip.pos.z + dz / h * mv);
        place(keloGroup, trip.pos);
        const now = wsDoorLocal(d, trip.pos, {}).across;
        if (atLine === null && now <= 0) atLine = wsDoorClearHeight(d);
        across = now;
      }
      return { waited, atLine, through: across < 0 };
    })())`));
    assert.ok(r.through, 'he went through');
    assert.ok(r.waited > 0 && r.waited <= 4000, `he waited ${r.waited} ms at the door`);
    assert.ok(r.atLine >= KELO_TOP + 0.1, `clear ${r.atLine.toFixed(2)} over the floor as he passes (needs ${(KELO_TOP + 0.1).toFixed(2)})`);
  });

  // (found driving the forklift off its charger, 1.7 from door 5)
  it('Workshop door 5: a drive that sets off next to it opens it before the vehicle moves', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop door 5');
      place(keloGroup, doorPt(d, 0, 40));
      const m = truck(1.8, 4.2, 5);
      m.rotation.y = d.along === 'x' ? Math.PI / 2 : 0;
      place(m, doorPt(d, 0, 4.2));
      const route = wsDoorRouteSet(m, [doorPt(d, 0, 4.2), doorPt(d, 0, -8)]);
      for (let i = 0; i < 120; i++) step();   // 1.9 s standing, about to set off
      const open = d.open;
      wsDoorRouteEnd(route);
      return { open, route: wsDoorRoute === null };
    })())`));
    assert.ok(r.open > 0.5, `the door is on its way up before the vehicle moves (open ${r.open.toFixed(2)})`);
    assert.ok(r.route, 'the route ends with the drive');
  });

  for (const d of doors.filter(x => x.kind === 'man')) {
    for (const dir of [-1, 1]) {
      it(`${d.name}: the leaf clears Kelo walking ${dir < 0 ? 'in' : 'out'}, and shuts after`, () => {
        const r = JSON.parse(run(`JSON.stringify((() => {
          resetDoors();
          const d = WS_DOOR_LIST.find(x => x.name === ${JSON.stringify(d.name)});
          let across = ${-dir} * 6, closest = 9, openAtLine = null;
          while (${dir} > 0 ? across < 6 : across > -6) {
            const next = across + ${dir} * INDOOR_WALK_SPEED * 0.016;
            const p = doorPt(d, 0, next);
            place(keloGroup, p);
            step();
            closest = Math.min(closest, segDist(p.x, p.z, leafSeg(d)));
            if (openAtLine === null && Math.sign(next) !== Math.sign(across)) openAtLine = d.open;
            across = next;
          }
          for (let i = 0; i < (WS_DOOR.hold + 1000 * WS_DOOR.swingS + 600) / 16; i++) step();
          return { closest, openAtLine, after: d.open, rot: d.part.rotation.y };
        })())`));
        assert.ok(r.closest >= KELO_HALF + 0.03, `leaf ${r.closest.toFixed(2)} units from his centre at the closest (needs ${(KELO_HALF + 0.03).toFixed(2)})`);
        assert.equal(r.openAtLine, 1, 'fully open as he passes through');
        assert.equal(r.after, 0, 'shut after');
      });
    }
  }

  it('Workshop staff door: it waits open while he stands at his spot outside it', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      const d = WS_DOOR_LIST.find(x => x.name === 'Workshop staff door');
      for (let a = 8; a > 1.2; a -= 2.2 * 0.016) { place(keloGroup, doorPt(d, 0, a)); step(); }
      for (let i = 0; i < 600; i++) step();   // 9.6 s standing there
      return { open: d.open };
    })())`));
    assert.equal(r.open, 1);
  });

  it('Hangar big door: see-through while Kelo is inside and the camera looks in from the front', () => {
    const r = JSON.parse(run(`JSON.stringify((() => {
      resetDoors();
      camera = new THREE.PerspectiveCamera();
      const d = WS_DOOR_LIST.find(x => x.name === 'Hangar big door');
      place(keloGroup, doorPt(d, 0, -6));
      place(camera, doorPt(d, 0, 20, 6));
      step(200);
      const inFront = d.fade[0].opacity;
      place(camera, doorPt(d, 0, -10, 6));
      step(200);
      const behind = d.fade[0].opacity;
      place(camera, doorPt(d, 0, 20, 6));
      place(keloGroup, doorPt(d, 0, 30));
      step(200);
      return { inFront, behind, out: d.fade[0].opacity };
    })())`));
    assert.equal(r.inFront, 0.14, 'see-through with him inside and the camera out in front');
    assert.equal(r.behind, 1, 'solid with the camera inside');
    assert.equal(r.out, 1, 'solid with him outside');
  });
});

require('node:test')('a round of the door sensors: where a body is to a door is the same number as asked one by one, also after its building moved', () => {
  const assert = require('node:assert/strict'), THREE = require('three'), src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/workshopbuilding.js'), 'utf8');
  const code = src.match(/const wsDoorRound = .*\n/)[0] + src.match(/function wsDoorLocal\(d, world, o\) \{[\s\S]*?\n    }\n/)[0];
  const { local, round } = new Function('THREE', 'const _wsdC = new THREE.Vector3();\n' + code + '\nreturn { local: wsDoorLocal, round: wsDoorRound };')(THREE);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, hosts = Array.from({ length: 4 }, () => { const up = new THREE.Group(), h = new THREE.Group(); up.add(h); return h; });
  for (let n = 0; n < 20; n++) {
    hosts.forEach(h => { [h, h.parent].forEach(g => { g.position.set(rnd() * 90, rnd(), rnd() * 90); g.rotation.y = rnd() * 6; }); h.parent.scale.setScalar(1 + rnd()); });
    const asks = Array.from({ length: 30 }, () => [{ host: hosts[Math.floor(rnd() * 4)], along: rnd() < 0.5 ? 'x' : 'z', c: rnd() * 9, p: rnd() * 9, out: rnd() < 0.5 ? 1 : -1, y0: rnd() }, new THREE.Vector3(rnd() * 90, rnd() * 3, rnd() * 90)]);
    round.on = true; round.n++; const together = asks.map(q => local(...q, {})); round.on = false;
    assert.deepEqual(together, asks.map(q => local(...q, {})));
  }
});
