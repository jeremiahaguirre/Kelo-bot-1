'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

// The downtown towers' rooms (js/latowerrooms.js, js/ladowntown.js): real sizes in metres, and lift doors
// that open only at the stop the cab stands at
const setup = () => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var LA_U = 1.6, LA_CURB = 0.15, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [], LA_LAYER = 3, graphicsLevel = 'balanced';
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 } };
    var boxes = [];
    // the builders' boxes and cylinders, recorded (sizes and centres in the units they were given in: metres here)
    function laBox(g, w, h, d, mat, x, y, z, o) { const m = new THREE.Mesh({}, mat); m.position.set(x, y, z); m.size = { w, h, d }; g.add(m); boxes.push({ g, w, h, d, x, y, z, mat }); return m; }
    function laCyl(g, r0, r1, h, mat, x, y, z) { const m = new THREE.Mesh({}, mat); m.position.set(x, y, z); g.add(m); return m; }
    function laPolNightMat() { return { userData: {}, side: 0 }; }
    function laPolSignNight() { return new THREE.Mesh({}, {}); }
    function laM(v) { return v * LA_U; }
    var tweens = 0;
    function laTween(ms, fn) { tweens++; fn(0.5); fn(1); return Promise.resolve(); }
    var laTrip = {}, rides = 0;
    function tripRide(ms, fn) { tweens++; rides++; fn(0.5, 0.5); fn(1, 1); return Promise.resolve(); }   // (js/basements.js)
  `);
  loadScript(ctx, 'js/latowerrooms.js');
  loadScript(ctx, 'js/ladowntown.js');
  return ctx;
};
// a lift as laBuildCoreLift returns it, with leaves that record where they are
const liftJs = `
  (() => {
    const leaf = x => ({ position: { x } });
    const leafW = 0.72, slide = 0.72, cx = 100;
    return {
      cab: { position: { y: 0.15 } }, y0: 0.15, y1: 57.5,
      doors: {
        cab: [leaf(-(leafW / 2 + slide)), leaf(leafW / 2 + slide)],
        landing: [leaf(cx - (leafW / 2 + slide)), leaf(cx + leafW / 2 + slide)],
        top: [leaf(cx - leafW / 2), leaf(cx + leafW / 2)],
        cx, leafW, slide, cabOpen: 1, landOpen: 1, topOpen: 0
      }
    };
  })()`;
const open = (leaves, cx, D) => Math.abs(leaves[1].position.x - cx) > D.leafW / 2 + 0.01;

describe('Tower lifts: landing doors at every stop', () => {
  it('a ride up shuts the cab and the lobby doors before it moves and opens the top landing on arrival', async () => {
    const ctx = setup();
    runInCtx(ctx, `var L = ${liftJs};`);
    await runInCtx(ctx, `laSkyLiftRide(L, true)`);
    const D = runInCtx(ctx, 'L.doors'), cabY = runInCtx(ctx, 'L.cab.position.y');
    assert.equal(cabY, 57.5);
    assert.equal(D.cabOpen, 1);
    assert.equal(D.topOpen, 1);
    assert.equal(D.landOpen, 0, 'the lobby doors are shut once the cab has gone');
    assert.equal(open(D.top, D.cx, D), true);
    assert.equal(open(D.landing, D.cx, D), false);
  });
  it('a ride down shuts the top landing and opens the lobby again; the top stays shut', async () => {
    const ctx = setup();
    runInCtx(ctx, `var L = ${liftJs};`);
    await runInCtx(ctx, `laSkyLiftRide(L, true).then(() => laSkyLiftRide(L, false))`);
    const D = runInCtx(ctx, 'L.doors');
    assert.ok(Math.abs(runInCtx(ctx, 'L.cab.position.y') - 0.15) < 1e-9);
    assert.equal(D.topOpen, 0);
    assert.equal(D.landOpen, 1);
    assert.equal(open(D.top, D.cx, D), false);
    assert.equal(open(D.landing, D.cx, D), true);
  });
  it('the doors are closed in their own tween before the cab moves (three tweens: close, ride, open)', async () => {
    const ctx = setup();
    runInCtx(ctx, `var L = ${liftJs}; tweens = 0;`);
    await runInCtx(ctx, `laSkyLiftRide(L, true)`);
    assert.equal(runInCtx(ctx, 'tweens'), 3);
    assert.equal(runInCtx(ctx, 'rides'), 1, 'the car and he are moved by tripRide, in the frame that draws them (he was a frame behind the car)');
  });
  it('the lift profile: 1.0 m/s² to 2.5 m/s in a tower under 60 m, 6 m/s above', () => {
    const ctx = setup();
    const a = runInCtx(ctx, 'laLiftProfile(35.8)'), b = runInCtx(ctx, 'laLiftProfile(120)');
    assert.equal(a.v, 2.5); assert.equal(a.a, 1.0);
    assert.ok(Math.abs(a.T - (35.8 / 2.5 + 2.5)) < 1e-9);
    assert.equal(b.v, 6);
  });
});

describe('Tower rooms: real sizes (metres)', () => {
  it('the fire stair: risers no more than 0.18 m, treads 0.28 m, flights at least 1.12 m wide, a 0.9 x 2.1 m door', () => {
    const ctx = setup();
    runInCtx(ctx, `boxes = []; var K = ltrKit(null); var p = new THREE.Group(); ltrStairCore(null, p, K, 3.2, 2.8, 5.0, {});`);
    const treads = runInCtx(ctx, `boxes.filter(b => Math.abs(b.d - 0.28) < 1e-9)`);
    assert.ok(treads.length >= 16, 'two flights of treads');
    const per = Math.ceil(Math.round(3.2 / 0.175) / 2);
    const first = treads.slice(0, per).map(b => b.h).sort((x, y) => x - y);
    const risers = first.map((h, i) => (i ? h - first[i - 1] : h));
    risers.forEach(r => assert.ok(r <= 0.18 + 1e-9, `riser ${r}`));
    treads.forEach(b => assert.ok(b.w >= 1.12, `flight ${b.w} m wide`));
    const leaf = runInCtx(ctx, `boxes.find(b => b.mat === K.doorSteel)`);
    assert.ok(leaf.w >= 0.88 && leaf.h >= 2.08, `door ${leaf.w} x ${leaf.h}`);
  });
  it('the viewing rail and the bar counter stand at 1.07 m; a dining table at 0.75 m', () => {
    const ctx = setup();
    runInCtx(ctx, `boxes = []; var K = ltrKit(null); ltrViewRail(new THREE.Group(), K, 6);`);
    const top = runInCtx(ctx, `Math.max(...boxes.map(b => b.y + b.h / 2))`);
    assert.ok(Math.abs(top - 1.095) < 0.03, `rail top ${top}`);
    runInCtx(ctx, `boxes = []; ltrBar(new THREE.Group(), K, 5);`);
    const counter = runInCtx(ctx, `boxes.find(b => b.mat === K.marble)`);
    assert.ok(Math.abs(counter.y + counter.h / 2 - 1.07) < 0.01, `counter top ${counter.y + counter.h / 2}`);
    runInCtx(ctx, `boxes = []; ltrDining(new THREE.Group(), K, 2.2);`);
    const table = runInCtx(ctx, `boxes[0]`);
    assert.ok(Math.abs(table.y + table.h / 2 - 0.7725) < 0.01);
  });
  it('the big surfaces are textured at real size (laTile), and doors in walls are 0.9 x 2.1 m', () => {
    const ctx = setup();
    const tiles = runInCtx(ctx, `(() => { const K = ltrKit(null); return [K.plaster, K.marble, K.wallStone].map(m => m.userData.laTile); })()`);
    // (the floors are laid in real metres by js/floors.js: tests/floors.test.js)
    assert.deepEqual([...runInCtx(ctx, `(() => { const K = ltrKit(null); return [K.floor, K.lobbyFloor, K.tile].map(m => m.userData.floor); })()`)], ['wideoak', 'marble', 'porcelain']);
    tiles.forEach(t => assert.ok(t > 1 && t < 3, `tile ${t}`));
    runInCtx(ctx, `boxes = []; var K = ltrKit(null); ltrWall(new THREE.Group(), K, 6, 3.2, [{ x: 0, w: 0.9 }]);`);
    const lintel = runInCtx(ctx, `boxes.find(b => b.mat === K.plaster && Math.abs(b.w - 0.9) < 1e-9)`);
    assert.ok(Math.abs(lintel.y - lintel.h / 2 - 2.1) < 1e-9, 'the opening is 2.1 m high');
  });
});

describe('Tower rooms: lit after dark', () => {
  it('each room light is off by day and comes up at night; none on Low', () => {
    const ctx = setup();
    runInCtx(ctx, `var dark = 0; function skyDarkness() { return dark; } var W = { ticks: [] }; var g = new THREE.Group();
      THREE.PointLight = function () { const o = new THREE.Object3D(); o.intensity = 0; o.layers = { enable() {} }; return o; };
      var L = ltrRoomLight(W, g, 0, 1, 0, 30, 20);`);
    runInCtx(ctx, `W.ticks.forEach(f => f(10));`);
    assert.equal(runInCtx(ctx, 'L.intensity'), 0);
    runInCtx(ctx, `dark = 0.9; W.ticks.forEach(f => f(20));`);
    assert.equal(runInCtx(ctx, 'L.intensity'), 30);
    runInCtx(ctx, `graphicsLevel = 'fast';`);
    assert.equal(runInCtx(ctx, 'ltrRoomLight(W, g, 0, 1, 0)'), null);
  });
});
