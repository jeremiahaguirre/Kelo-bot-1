'use strict';
// What he steers with moves with what the machine does (js/cabcontrols.js, BUG-559): in the Blender files nothing turned the wheel (ctl_steering),
// the two older tractors' wheels turned to the wrong side, and in both a hidden wheel left him holding nothing.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three'), src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ctx = vm.createContext({ THREE, Math, Object, Number }); vm.runInContext(src('js/cabcontrols.js') + '\nthis.X = { CAB_WHEEL, cabHandsNew, cabHandsStep, cabWheelMake, cabWheelTurn, cabWheelSlew, cabControlsFrame };', ctx);
const X = ctx.X, DIR = path.join(__dirname, '../assets/models/vehicles');
const nodes = f => { const b = fs.readFileSync(path.join(DIR, f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))).nodes; };
// (the turns a drive has: hard left, straight, hard right, straight; each frame's hands)
const drive = (dt, f) => { const S = X.cabHandsNew(), T = { at: 0, vel: 0 }; for (let t = 0; t < 12; t += dt) { const want = t < 1 ? 0 : t < 4 ? 0.5 : t < 6 ? 0 : t < 9 ? -0.5 : 0, was = T.at; X.cabWheelSlew(T, want * X.CAB_WHEEL.ratio, dt); X.cabHandsStep(S, T.at - was, dt); f(S, T, T.at - was, t); } return { S, T }; };

describe('the steering wheel and his hands (js/cabcontrols.js)', () => {
  it('every wheel in a vehicle file turns to the left when he goes left, on its own slanted axis', () => {
    let n = 0;
    for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.glb'))) for (const q of nodes(f).filter(o => /^(ctl_steering|steeringWheel)$/.test(o.name))) {
      const m = new THREE.Object3D(), o = new THREE.Object3D(); m.rotation.y = 1.1; m.add(o); o.quaternion.fromArray(q.rotation); if (q.name === 'ctl_steering') o.userData.restQuaternion = o.quaternion.clone();
      const w = X.cabWheelMake(o, m, q.name === 'ctl_steering' ? 'x' : 'z'), ax = w.ax.clone().applyQuaternion(o.quaternion);
      assert.ok(ax.x < 0 && ax.y > 0.4 && Math.abs(ax.z) < 0.01, `${f}: the column points at him, ${ax.toArray().map(x => x.toFixed(2))}`);
      // the rim's top (highest point of it) goes to his left, the model's -z
      const top = new THREE.Vector3(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), local = top.clone().applyQuaternion(o.quaternion.clone().invert());
      X.cabWheelTurn(w, 0.4); assert.ok(local.clone().applyQuaternion(o.quaternion).z < -0.3, `${f} turns to the left`);
      const still = w.ax.clone().applyQuaternion(o.quaternion); assert.ok(still.distanceTo(ax) < 1e-6, f + ': round its own column');
      X.cabWheelTurn(w, 0); assert.ok(o.quaternion.angleTo(w.rest) < 2e-3); n++;
    }
    assert.ok(n >= 15, n + ' wheels');
  });
  it('one hand always holds, each stays on his own side of the rim, and none jumps', () => {
    for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 20]) {
      let last = null, passes = 0; const top = X.CAB_WHEEL;
      const r = drive(dt, (S, T, d, t) => {
        assert.ok(!(S.l.go && S.r.go), 'both off the rim at ' + t);
        for (const s of ['l', 'r']) { assert.ok(Math.abs(S[s].a) < top.most - 1e-6, `${s} ${S[s].a.toFixed(2)}: the rim slid through his hand (${dt})`); if (last) { const v = Math.abs(S[s].a - last[s].a) / dt; assert.ok(v < 8, `${s} ${v.toFixed(1)} rad/s at ${t.toFixed(2)}`); if (S[s].go && !last[s].go) passes++; if (!S[s].go && !last[s].go) assert.ok(Math.abs(S[s].a - last[s].a - d) < 1e-9, 'a hand that holds goes with the rim'); } }
        last = { l: { a: S.l.a, go: S.l.go }, r: { a: S.r.a, go: S.r.go } };
      });
      assert.ok(passes >= 6, 'he passes it on: ' + passes); assert.equal(r.T.at, 0); assert.ok(Math.abs(r.S.l.a) < 0.11 && Math.abs(r.S.r.a) < 0.11, 'his hands are back at their places');
    }
  });
  it('the wheel is smooth and ends in the middle', () => {
    let v0 = 0; drive(1 / 60, (S, T, d) => { const v = d * 60; assert.ok(Math.abs(v) <= X.CAB_WHEEL.rate + 1e-9); assert.ok(Math.abs(v - v0) <= X.CAB_WHEEL.acc / 60 * 2.1, `${v0} -> ${v}`); v0 = v; });
  });
  it('the excavator\'s joysticks move with what it digs with, and rest when it rests', () => {
    const holder = () => { const o = new THREE.Object3D(); o.userData.restQuaternion = o.quaternion.clone(); return o; }, part = () => new THREE.Object3D(), tip = o => new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion);
    const C = { joy_L: holder(), joy_R: holder(), travel_L: holder(), travel_R: holder() }, m = new THREE.Object3D(); Object.assign(m.userData, { house: part(), boom: part(), stick: part(), bucket: part() });
    const cab = { model: { userData: { controls: C } }, hand: { l: null, r: null } }; ctx.keloCabOf = () => cab; const rs = { steering: [], steer: 0, speed: 0 };
    const run = (n, f) => { for (let i = 0; i < n; i++) { f(i); X.cabControlsFrame({}, m, rs, 1 / 60, true); } };
    run(40, () => { m.userData.boom.rotation.z += 0.8 / 60; m.userData.house.rotation.y += 1.2 / 60; });
    assert.ok(tip(C.joy_R).x < -0.15, 'back: the boom goes up'); assert.ok(tip(C.joy_L).z < -0.15, 'to the left: it swings left');
    run(60, () => {}); assert.ok(tip(C.joy_R).y > 0.9999 && tip(C.joy_L).y > 0.9999, 'upright again');
    run(40, () => { rs.speed = 2; }); assert.ok(tip(C.travel_L).x > 0.15 && tip(C.travel_R).x > 0.15, 'both travel levers forward as it goes forward');
    delete ctx.keloCabOf;
  });
  it('on the forklift one hand is on the lever that works the mast, the other goes round with the wheel (BUG-760)', () => {
    const holder = (x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.userData.restQuaternion = o.quaternion.clone(); return o; }, on = (o, x, y, z) => { const g = new THREE.Object3D(); g.position.set(x, y, z); o.add(g); return g; }, m = new THREE.Object3D(), at = o => o.getWorldPosition(new THREE.Vector3());
    const C = { steering: holder(0.07, 1.46, 0), lift: holder(0.31, 1.15, 0.17), tilt: holder(0.31, 1.15, 0.22) }; Object.values(C).forEach(o => m.add(o)); m.userData.carriage = new THREE.Object3D(); m.userData.mast = new THREE.Object3D();
    const cab = { model: { userData: { controls: C } }, mast: { lift: on(C.lift, -0.14, 0.15, 0.02), tilt: on(C.tilt, -0.14, 0.15, 0.02) }, hand: { l: on(C.lift, -0.14, 0.15, 0.02), r: on(C.steering, 0, 0.08, -0.14) } }; ctx.keloCabOf = () => cab;
    const rs = { steering: [], steer: 0, speed: 0 }, run = (n, f) => { for (let i = 0; i < n; i++) { f(i); X.cabControlsFrame({}, m, rs, 1 / 60, true); m.updateMatrixWorld(true); } };
    run(40, () => { m.userData.carriage.position.y += 0.28 / 60; }); assert.ok(at(cab.hand.l).distanceTo(at(cab.mast.lift)) < 1e-6, 'on the lift lever'); assert.ok(C.lift.quaternion.angleTo(C.lift.userData.restQuaternion) > 0.15, 'and pulls it');
    let was = at(cab.hand.l), most = 0; run(40, () => { m.userData.mast.rotation.z += 0.11 / 60; const p = at(cab.hand.l); most = Math.max(most, p.distanceTo(was)); was = p; }); assert.ok(at(cab.hand.l).distanceTo(at(cab.mast.tilt)) < 1e-6, 'over to the tilt lever'); assert.ok(most < 0.02, 'no jump: ' + most);
    const r0 = at(cab.hand.r); run(60, () => { rs.steer = 0.4; }); assert.ok(at(cab.hand.r).distanceTo(r0) > 0.1 && Math.abs(at(cab.hand.r).distanceTo(at(C.steering)) - r0.distanceTo(at(C.steering))) < 1e-6, 'round with the rim');
    delete ctx.keloCabOf;
  });
  it('his hands\' own places are at 9 and 3, and none goes up to the rim\'s top (he leaned into the wheel for it)', () => {
    const W = X.CAB_WHEEL, top = 60 * Math.PI / 180 + W.down;   // (the files' marks are 60 degrees from the top)
    for (const s of ['l', 'r']) drive(1 / 60, S => { const up = s === 'l' ? S.l.a : -S.r.a; assert.ok(top - up > 0.85, `${s} ${(top - up).toFixed(2)} rad from the top`); });
  });
  it('a wheel hidden for the made one comes back with the file, and his hands are hung anew', () => {
    const s = src('js/cabs.js'), f = s.slice(s.indexOf('function cabWheelBack('), s.indexOf('const _cabW = '));
    const c = vm.createContext({ vehicleRideStates: new Map() }), o = { visible: false, userData: { steeringWheel: false } }, m = { userData: { keloCab: {} } }, rs = { steering: [] }; c.vehicleRideStates.set(m, rs); c.m = m; c.cab = { hidWheel: o };
    vm.runInContext(f + ';cabWheelBack(m, cab, true)', c);
    assert.ok(o.visible && o.userData.steeringWheel && rs.steering[0].o === o && !m.userData.keloCab);
    assert.match(s, /old\.visible = false; cab\.hidWheel = old;/);
  });
});
