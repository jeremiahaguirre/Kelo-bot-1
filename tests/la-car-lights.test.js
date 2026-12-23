'use strict';
// LA car lamps are light, not objects (js/latraffic.js): no solid cone beams on the cars; a fixed pool of real
// SpotLights rides on the nearest cars, handed between cars only after fading out; the rest light the road.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

const setup = (level = 'balanced') => {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var LA_ROAD_HALF = 11.6, LA_WALK_W = 6.4, LA_CURB = 0.15, LA_LANE_INNER = 2.8, LA_ORIGIN = { x: 12000, z: 0 }, LA_BUILDERS = [], LA_K = 0.5, LA_LAYER = 5;
    var graphicsLevel = '${level}';
    function laSheet(px, py) { return { x: (px - 1000) * LA_K, z: (py - 746) * LA_K }; }
    var cones = 0, spots = 0;
    THREE.ConeGeometry = function () { cones++; return new THREE.Object3D(); };
    THREE.SpotLight = function () { spots++; const o = new THREE.Object3D(); o.isSpotLight = true; o.intensity = 0; o.target = new THREE.Object3D(); o.layers = { enable() {} }; return o; };
    THREE.PlaneGeometry = THREE.CircleGeometry = function () { const o = new THREE.Object3D(); o.rotateX = () => o; return o; };
    THREE.MeshBasicMaterial = function (p) { return Object.assign({ userData: {} }, p); };
    function laCarModel() { const g = new THREE.Group(); g.userData.len = 7.68; g.userData.rig = { wheels: [], steer: [], brakeMat: { emissiveIntensity: 0 }, sigL: [], sigR: [] }; return g; }
  `);
  loadScript(ctx, 'js/latrain.js');
  loadScript(ctx, 'js/latraffic.js');
  runInCtx(ctx, `
    var hs = [{ z: -146, a: -272.5, b: 416 }, { z: 41.2, a: -272.5, b: 257.9 }, { z: 190.9, a: -272.5, b: 257.9 }];
    var vs = [{ x: -156, a: -146, b: 310.8 }, { x: 95.7, a: -185.5, b: 310.8 }, { x: 257.9, a: -185.5, b: 310.8 }];
    var crossings = []; hs.forEach(h => vs.forEach(v => crossings.push({ x: v.x, z: h.z })));
    var W = { streets: { hs, vs, crossings }, group: new THREE.Group(), ticks: [], crowd: { people: [] } };
    laRunAll(laBuildTraffic(W));
  `);
  return ctx;
};
// cars as the lights see them: a position each, and somewhere to mount a light
const fakeCars = (ctx, xs) => runInCtx(ctx, `var FC = ${JSON.stringify(xs)}.map(x => ({ car: Object.assign(new THREE.Group(), {}), len: 7.68, lamps: null }));
  FC.forEach((d, i) => { d.car.position.x = ${JSON.stringify(xs)}[i]; }); FC.length`);

describe('LA car lamps: light, not objects', () => {
  it('builds no solid cone beams on any traffic car, and a fixed pool of real lights', () => {
    const ctx = setup('balanced');
    const r = runInCtx(ctx, `({ cones, spots, cars: W.traffic.cars.length, pool: W.carSpots.length })`);
    assert.equal(r.cones, 0, 'no ConeGeometry beams');
    assert.equal(r.cars, 9);
    assert.equal(r.pool, 3, 'three real lights on balanced');
    assert.equal(r.spots, 3, 'made once with the town');
    const f = setup('fast'); assert.equal(runInCtx(f, `W.carSpots.length`), 1);
    const h = setup('high'); assert.equal(runInCtx(h, `W.carSpots.length`), 5);
  });

  it('the real lights go to the nearest cars, and are dark by day and lit at night', () => {
    const ctx = setup('balanced');
    fakeCars(ctx, [400, 10, 200, 30, 20, 300]);
    const r = runInCtx(ctx, `(() => {
      const S = laCarSpotPool(FC, 3), eye = { x: 0, z: 0 };
      for (let f = 0; f < 120; f++) laCarLightsTick(S, FC, 0, 1 / 60, eye);
      const day = S.map(s => s.light.intensity);
      for (let f = 0; f < 120; f++) laCarLightsTick(S, FC, 1, 1 / 60, eye);
      return { held: S.map(s => s.car).sort((a, b) => a - b), day, night: S.map(s => s.light.intensity) };
    })()`);
    assert.equal(JSON.stringify(r.held), '[1,3,4]', 'cars at 10, 20 and 30 hold the lights');
    r.day.forEach(i => assert.equal(i, 0));
    r.night.forEach(i => assert.ok(i > 100, `lit at night (${i})`));
  });

  it('a light fades out before it moves to another car, and never jumps or flickers', () => {
    const ctx = setup('balanced');
    fakeCars(ctx, [10, 200]);
    const r = runInCtx(ctx, `(() => {
      const S = laCarSpotPool(FC, 1), eye = { x: 0, z: 0 }, trace = [];
      for (let f = 0; f < 60; f++) laCarLightsTick(S, FC, 1, 1 / 60, eye);
      // the second car comes much nearer than the first: the light goes over to it
      FC[1].car.position.x = 3; FC[0].car.position.x = 150;
      for (let f = 0; f < 90; f++) { laCarLightsTick(S, FC, 1, 1 / 60, eye); trace.push({ car: S[0].car, i: S[0].light.intensity, parent: S[0].light.parent === FC[1].car ? 1 : 0 }); }
      return trace;
    })()`);
    const maxStep = 900 / 0.4 / 60 + 1e-6;   // power / fade time per frame at 60 fps
    for (let k = 1; k < r.length; k++) assert.ok(Math.abs(r[k].i - r[k - 1].i) <= maxStep, `no jump at frame ${k}`);
    const moved = r.findIndex(t => t.car === 1);
    assert.ok(moved > 0, 'moved to the nearer car');
    assert.equal(r[moved].i, 0, 'it moves only when dark');
    assert.equal(r[moved].parent, 1, 'it rides on the new car');
    assert.ok(r[r.length - 1].i > 800, 'and comes back up there');
    // after moving it stays: no swapping back
    assert.ok(r.slice(moved).every(t => t.car === 1));
  });

  it('two cars at about the same distance do not swap the light back and forth', () => {
    const ctx = setup('balanced');
    fakeCars(ctx, [40, 42]);
    const swaps = runInCtx(ctx, `(() => {
      const S = laCarSpotPool(FC, 1), eye = { x: 0, z: 0 }; let swaps = 0, last = S[0].want;
      for (let f = 0; f < 600; f++) {
        // they trade places by a couple of metres, back and forth
        FC[0].car.position.x = 41 + 2 * Math.sin(f / 20); FC[1].car.position.x = 41 - 2 * Math.sin(f / 20);
        laCarLightsTick(S, FC, 1, 1 / 60, eye);
        if (S[0].want !== last) { swaps++; last = S[0].want; }
      }
      return swaps;
    })()`);
    assert.equal(swaps, 0);
  });

  it('the headlamps of a car behind reach and light the back of the car in front (measured)', () => {
    const ctx = setup('balanced');
    const r = runInCtx(ctx, `(() => {
      const S = W.carSpots[0], sp = S.light, L = 7.68, C = LA_CAR_SPOT;
      const lx = sp.position.x, ly = sp.position.y, tx = sp.target.position.x, ty = sp.target.position.y;
      const ax = tx - lx, ay = ty - ly, al = Math.hypot(ax, ay), out = [];
      // the back of a car ahead, gap g metres from this car's front, bumper height 0.5-1.0 m
      [2, 5, 10, 20, 30].forEach(gm => [0.5, 1.0].forEach(hm => {
        const px = L / 2 + gm * 1.6 - lx, py = hm * 1.6 - ly, pl = Math.hypot(px, py);
        out.push({ gm, hm, ang: Math.acos((px * ax + py * ay) / (pl * al)), dist: pl });
      }));
      return { out, angle: C.angle, range: C.range };
    })()`);
    r.out.forEach(p => {
      assert.ok(p.ang < r.angle, `inside the beam at ${p.gm} m, ${p.hm} m up (${p.ang.toFixed(3)} rad)`);
      assert.ok(p.dist < r.range, `within reach at ${p.gm} m`);
    });
  });

  it('cars without a real light light the road ahead and glow red behind at night, nothing by day', () => {
    const ctx = setup('balanced');
    const r = runInCtx(ctx, `(() => {
      const cars = W.traffic.cars;
      laCarLightsTick(W.carSpots, cars, 0, 1 / 60, { x: 0, z: 0 });
      const day = cars.map(d => d.lamps.head.visible || d.lamps.tail.visible);
      for (let f = 0; f < 60; f++) laCarLightsTick(W.carSpots, cars, 1, 1 / 60, { x: 0, z: 0 });
      const held = new Set(W.carSpots.map(s => s.car));
      return { day, free: cars.filter((d, i) => !held.has(i)).map(d => [d.lamps.head.material.opacity, d.lamps.tail.material.opacity]),
        heldHead: cars.filter((d, i) => held.has(i)).map(d => d.lamps.head.material.opacity) };
    })()`);
    r.day.forEach(v => assert.equal(v, false));
    r.free.forEach(([h, t]) => { assert.ok(h > 0.3); assert.ok(t > 0.1); });
    r.heldHead.forEach(h => assert.ok(h < 0.01, 'a car with a real light dims its road pool'));
  });
});
