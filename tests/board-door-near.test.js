'use strict';

// js/boarding.js boardFrame: a machine's door opens as he comes up to its boarding spot to get in. The spot is dear to work out
// and was asked for every machine with a door, every frame he walked anywhere.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  const NAMES = ['A dump truck', 'A crawler bulldozer with a six-way blade', 'A motor grader with a 14 ft moldboard', 'A KX308 excavator'];
  state.vehicles = NAMES.map((name, i) => ({ id: 'v' + i, name, kind: vehicleKindKey(name), x: 300 + i * 40, z: 300, rotY: i, fuel: 100 }));
  state.riding = null; state.isWalking = true;
  let asked = 0; const spot = boardingSpot; boardingSpot = v => { asked++; return spot(v); };
  state.vehicles.forEach((v, i) => {
    const m = new THREE.Group(); m.position.set(v.x, 0, v.z); m.rotation.y = v.rotY;
    const door = new THREE.Group(); m.add(door); Object.assign(m.userData, { door, seat: { x: 1.5, z: 0 } });
    vehicleMeshes[v.id] = m; drvDims[v.id] = { v, kind: v.kind, len: 8 + i * 2, wid: 4, half: 2, turnR: 6, cx: 0, shape: 0 };
  });
  drvSize = v => drvDims[v.id];
  let now = 1e6; const frame = () => { now += 100; boardFrame(now); };
  const door = v => Math.abs(vehicleMeshes[v.id].userData.door.rotation.y);
`;

describe('the door of a machine he walks up to', () => {
  it('opens for him exactly when it did before: his way ends at its spot, and he is 2.2 from that', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      let seed = 7, opened = 0, wrong = 0, n = 0; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
      for (const v of state.vehicles) for (let k = 0; k < 400; k++) {
        const b = spot(v), a = rnd() * 6.283, d = rnd() * 3.2, e = rnd() * 6.283, f = rnd() * 0.45;
        state.botPos = { x: b.x + Math.cos(a) * d, z: b.z + Math.sin(a) * d }; state.targetPos = { x: b.x + Math.cos(e) * f, z: b.z + Math.sin(e) * f };
        const want = Math.hypot(state.targetPos.x - b.x, state.targetPos.z - b.z) < 0.3 && Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z) < 2.2;
        vehicleMeshes[v.id].userData.door.rotation.y = 0; frame(); n++;
        if (want) opened++; if (want !== door(v) > 0) wrong++;
      }
      return JSON.stringify({ n, opened, wrong });
    })()`));
    assert.ok(r.opened > 200, JSON.stringify(r)); assert.equal(r.wrong, 0, JSON.stringify(r));
  });
  it('is wide open by the time he stands there, and nobody asks for a spot while he walks elsewhere', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const v = state.vehicles[1], b = spot(v); state.targetPos = { ...b }; let far = 0, near = 0;
      asked = 0;
      for (let d = 30; d > 0; d -= 0.15) { state.botPos = { x: b.x + d, z: b.z }; const was = asked; frame(); if (d > 2.6) far += asked - was; else near = Math.max(near, asked - was); }
      return JSON.stringify({ far, near, open: door(v), full: BOARD_OPEN, others: state.vehicles.filter(o => o !== v).map(door) });
    })()`));
    assert.equal(r.far, 0, JSON.stringify(r)); assert.equal(r.near, 1, 'only the machine beside him: ' + JSON.stringify(r));
    assert.equal(r.open, r.full); assert.deepEqual(r.others, [0, 0, 0]);
  });
  it('stays shut while he is on foot at work on it in the garage hall, his place there being where he would get in (BUG-407)', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP}
      const v = state.vehicles[3], o = state.vehicles[1], at = q => { const b = spot(q); state.botPos = { ...b }; state.targetPos = { ...b }; for (let i = 0; i < 20; i++) frame(); return door(q); };
      wnTrip.vehicle = v; indoorTrip.active = true; const work = at(v), other = at(o);
      indoorTrip.active = false; const then = at(v); wnTrip.vehicle = null;
      return JSON.stringify({ work, other, then, full: BOARD_OPEN });
    })()`));
    assert.equal(r.work, 0, 'shut while he works on it'); assert.equal(r.other, r.full, 'another machine opens for him as ever'); assert.equal(r.then, r.full, 'and this one when he gets in to drive it out');
  });
  // (the excavator's went 12.5 cm into his trunk as he stood beside it, just out of it)
  it('waits for him to step out of its way before it shuts, but not for ever, and shuts at once when he is clear of it', async () => {
    // (the real three.js: the bundle's stand-in measures nothing)
    const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three'), src = fs.readFileSync(path.join(__dirname, '../js/boarding.js'), 'utf8');
    const m = new THREE.Group(), d = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.1), new THREE.MeshBasicMaterial()), v = { id: 'v', kind: 'truck', x: 300, z: 300 };
    m.position.set(300, 0, 300); d.position.set(2, 0, -2); leaf.position.set(-1, 1, 0); d.add(leaf); m.add(d); Object.assign(m.userData, { door: d, doorHinge: 'front' });
    const ctx = vm.createContext({ THREE, Math, Map, performance, state: { vehicles: [v], riding: null, botPos: { x: 0, z: 0 } }, vehicleMeshes: { v: m } });
    vm.runInContext(src.slice(src.indexOf('const BOARD_OPEN'), src.indexOf('if (typeof keloEveryFrame')) + '; globalThis.f = boardFrame;', ctx);
    let now = 1e6; const shut = (x, z) => { d.rotation.y = -1.25; d.userData.boardWaits = 0; ctx.state.botPos = { x: 300 + x, z: 300 + z }; let ms = 0; for (; ms < 5000 && d.rotation.y < -1.24; ms += 100) ctx.f(now += 100); return ms; };
    const r = { inWay: shut(1, -2.6), beside: shut(1, -6), behind: shut(5, -2.6) };
    assert.ok(r.inWay >= 3000 && r.inWay < 3400, JSON.stringify(r)); assert.ok(r.beside <= 100 && r.behind <= 100, JSON.stringify(r));
  });
  // (the excavator's in the haul: no route knows an open door, he stood against it till it shut on him)
  it('goes round its free edge as he leaves, and is left alone when it is not in his way', () => {
    const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three'), src = fs.readFileSync(path.join(__dirname, '../js/boarding.js'), 'utf8');
    const m = new THREE.Group(), d = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.1), new THREE.MeshBasicMaterial());
    d.position.set(-0.7, 0, -1.8); leaf.position.set(1, 1, 0); d.add(leaf); m.add(d); m.userData.door = d; d.rotation.y = 1.25;
    const ctx = vm.createContext({ THREE, Math, Map, performance, m, d, state: { vehicles: [], riding: null, botPos: { x: 0.05, z: -2.96 } }, vehicleMeshes: {} });
    vm.runInContext('let currentPath = [];' + src.slice(src.indexOf('const BOARD_OPEN'), src.indexOf('if (typeof keloEveryFrame')) + '; globalThis.go = p => { currentPath = [p]; boardRoundDoor(m, d); boardRoundDoor(m, d); return currentPath; };', ctx);
    const P = ctx.go({ x: -4, z: -3 }), tip = [-0.7 + 2 * Math.cos(1.25), -1.8 - 2 * Math.sin(1.25)];
    assert.equal(P.length, 3, 'once, two points');
    let q = { x: 0.05, z: -2.96 }, near = 9;   // (how near his way comes to the door's edge, and that it cuts nowhere through it)
    const side = (x, z) => (x + 0.7) * Math.sin(1.25) + (z + 1.8) * Math.cos(1.25);
    for (const n of P) { for (let k = 0; k <= 50; k++) { const x = q.x + (n.x - q.x) * k / 50, z = q.z + (n.z - q.z) * k / 50; if (Math.abs(side(x, z)) < 0.03) near = Math.min(near, Math.hypot(x + 0.7, z + 1.8)); } q = n; }
    assert.ok(near > 2.3, `past its edge, ${near.toFixed(2)} from the hinge of a door 2 long`);
    assert.ok(P.slice(0, 2).every(n => Math.hypot(n.x - tip[0], n.z - tip[1]) > 0.35));
    assert.equal(ctx.go({ x: 3, z: -5 }).length, 1);
  });
  // (he got off the bike beside the ferry pier's end, his shins 5 cm in its boards)
  it('nobody gets in or out in the ferry pier\'s deck, only where it stands', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { window.keloFerryPierBox = { x0: 7.5, x1: 13.5, z0: 8.45, z1: 24.5 }; getAnalyticalGroundHeight = () => 0.05; let up = true; boatPierStanding = () => up; worldObstacles = [];
      const a = [[11.4, 9.4], [11.4, 8.3], [11.4, 7.5], [15, 9.4]].map(q => boardingSpotInside({ x: q[0], z: q[1] })); up = false; return JSON.stringify([a, boardingSpotInside({ x: 11.4, z: 9.4 })]); })()`));
    assert.deepEqual(r, [[true, true, false, false], false]);
  });
});
