'use strict';
// js/scriptmoves.js: a move a script plays passes the last check (js/vehiclesolid.js) all along its way: what is in the way stops
// it, the one who pushes it does not, it goes on when the way is free, and it never waits for ever.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');

function world() {
  const ctx = vm.createContext({ THREE, Math, Map, Set, console, performance: { now: () => ctx.t }, t: 0, window: { KELO_SOLID_OFF: true }, state: { vehicles: [], riding: null, botPos: { x: 0, z: 0 }, botRotY: 0 }, vehicleMeshes: {},
    keloGroup: { position: { x: 500, z: 500, y: 0 } }, getIslandGroundHeight: () => 0, drvNote() {}, renderAllUI() {}, keloClock: () => { const t0 = ctx.t; return () => ctx.t - t0; } });
  for (const f of ['vehiclesolid', 'scriptmoves']) vm.runInContext(fs.readFileSync(path.join(__dirname, `../js/${f}.js`), 'utf8'), ctx);
  ctx.car = (id, x, z, rotY = 0) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(7, 2, 2.6), new THREE.MeshBasicMaterial());
    m.position.y = 1.5; g.add(m); g.position.set(x, 0, z); g.rotation.y = rotY; ctx.vehicleMeshes[id] = g; new THREE.Scene().add(g);
    const v = { id, name: 'A ' + id, kind: 'pickup', x, z, rotY }; ctx.state.vehicles.push(v); return v;
  };
  ctx.put = (id, x, z) => { ctx.vehicleMeshes[id].position.set(x, 0, z); };
  ctx.ask = (code, o) => { Object.assign(ctx, o); return vm.runInContext(code, ctx); };
  return ctx;
}

it('sees what is in the way on any leg of the move, not only the first', () => {
  const w = world(), v = w.car('a', 0, 0);
  w.car('b', 10, 10);
  assert.equal(w.ask('smFree(v, [{ x: 10, z: 0, rotY: 0 }])', { v }), null);
  assert.equal(w.ask('smFree(v, [{ x: 10, z: 0, rotY: 0 }, { x: 10, z: 9, rotY: 0 }])', { v }).id, 'b');
  assert.equal(w.ask('smFree(v, [{ x: 0, z: 10, rotY: 0 }])', { v }), null, 'beside it');
  assert.equal(w.ask('smFree(v, [{ x: 0, z: 10, rotY: 0 }, { x: 0, z: 10, rotY: 1.4 }, { x: 5, z: 10, rotY: 1.4 }])', { v }).id, 'b', 'turned first, then on');
});

it('the clock stands still while the way is shut, goes on when it is free, and gives up in the end', () => {
  const w = world(), v = w.car('a', 0, 0); w.car('b', 10, 0);
  const ran = w.ask('smClock(v, t => ({ x: t / 1000, z: 0, rotY: 0 }))', { v });
  let x = 0; const run = ms => { for (let i = 0; i < ms / 100; i++) { w.t += 100; x = ran() / 1000; w.put('a', x, 0); } };
  run(8000);
  assert.ok(x > 2.5 && x <= 3, `short of it: ${x}`);
  assert.equal(ran.over(), false);
  w.put('b', 40, 0); run(2000);
  assert.ok(x > 4.5, `on again: ${x}`);
  w.put('b', x + 7.2, 0); run(16000);
  assert.equal(ran.over(), true);
  assert.match(w.state.speechBubble, /in the way/);
});

it('he who pushes it is not in its way, someone else on foot is', () => {
  const w = world(), v = w.car('a', 0, 0);
  Object.assign(w.keloGroup.position, { x: 4.5, z: 0 });
  assert.equal(w.ask("smFree(v, [{ x: 3, z: 0, rotY: 0 }], ['kelo'])", { v }), null);
  assert.equal(w.ask('smFree(v, [{ x: 3, z: 0, rotY: 0 }])', { v }).id, 'kelo');
});

it('the gate for a drive along points: shut at another vehicle, open away from it, over after a while', () => {
  const w = world(), v = w.car('a', 0, 0); w.car('b', 8, 0);
  w.state.riding = 'a'; w.state.botRotY = Math.PI / 2;
  const g = w.ask('smGate(v)', { v }), go = x => { g.before(); const was = w.state.botPos; w.state.botPos = { x, z: 0 }; const b = g.blocked(); if (b) w.state.botPos = was; else w.put('a', x, 0); return b; };
  assert.equal(go(0.5), false);
  assert.equal(go(1.5), true);
  w.t += 16000; assert.equal(go(1.5), true); assert.equal(g.over(), true);
  assert.equal(go(0), false); assert.equal(g.over(), false);
});

it('a tree it pushes over goes over about its foot and on before the blade, never into the dozer', () => {
  const w = world(), v = w.car('a', 0, 0), tree = new THREE.Group();
  w.vehicleMeshes.a.children[0].position.y = 1;   // (a blade down to the ground)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 10, 8)); trunk.position.y = 5; tree.add(trunk); tree.position.set(4.6, 0, 0); tree.rotation.y = 1;
  new THREE.Scene().add(tree);
  const ahead = w.ask('smAhead(v, tree)', { v, tree }), q0 = tree.quaternion.clone(), axis = new THREE.Vector3(0, 0, -1), box = new THREE.Box3();
  assert.equal(ahead({ x: 0, z: 0 }, 1, 0), 0, 'not touched yet');
  let on = 0;
  for (let k = 0; k <= 1.0001; k += 0.02) {
    const far = k * 1.9;
    tree.quaternion.setFromAxisAngle(axis, k * Math.PI / 2).multiply(q0); tree.position.x = 4.6 + on;
    const more = ahead({ x: far, z: 0 }, 1, 0); assert.ok(more < 0.35, `no jump: ${more} at ${k}`); on += more; tree.position.x += more;
    assert.ok(ahead({ x: far, z: 0 }, 1, 0) < 1e-6);
  }
  tree.updateMatrixWorld(true); box.setFromObject(tree);
  assert.ok(on > 0.5, `shoved on by ${on}`); assert.ok(box.min.x > 1.9 + 3.5, `its foot ahead of the blade: ${box.min.x}`);
});

it('BUG-780: what he drives out of the way goes beside the roads; onto one only where there is nothing else', async () => {
  const play = async onRoad => {
    const w = world(), v = w.car('a', 0, 0), went = [];
    Object.assign(w, { WATER_LEVEL: -5, onKeloRoad: onRoad, vsInDrawn: () => ({ max: 0 }), driveVehicle: async (q, to) => { went.push({ x: to.x, z: to.z }); q.x = to.x; q.z = to.z; w.put('a', to.x, to.z); return true; } });
    const ok = await w.ask("smMakeWay(() => (Math.hypot(v.x, v.z) < 5 ? ['a'] : []), (x, z, r) => Math.hypot(x, z) > 5 + r, 'my airplane')", { v });
    return { ok, at: went[went.length - 1], n: went.length };
  };
  const free = await play(() => false); assert.ok(free.ok); assert.ok(Math.abs(free.at.z) < 0.1, 'no road: straight on or back, the nearest');
  const road = (x, z, pad = 0) => Math.abs(z) < 4 + pad || Math.abs(x) < 4 + pad;   // (a crossing: straight on and to the side is road)
  const off = await play(road); assert.ok(off.ok); assert.equal(off.n, 1); assert.equal(road(off.at.x, off.at.z), false, JSON.stringify(off.at));
  const past = await play((x, z, pad = 0) => Math.hypot(x, z) < 18 + pad); assert.ok(past.ok); assert.ok(Math.hypot(past.at.x, past.at.z) > 18, 'past it on the same line');
  const all = await play(() => true); assert.ok(all.ok, 'nothing but road: there all the same'); assert.equal(all.n, 1);
});
