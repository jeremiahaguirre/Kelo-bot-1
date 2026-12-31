'use strict';

// js/lamap.js & js/latrip.js LA Valley Tunnel exit: hollow portal & bore clearing the full train
// cross-section, north-facing sign & warning beacons, embankment cover, and portalS-aligned arrival/departure.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function setupStationCtx() {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var LA_ACTIVITIES = [];
    var indoorTrip = { pos: { x: 0, y: 0, z: 0 }, pose: null };
    var state = { speechBubble: '', moodTitle: '', moodEmoji: '', currentLocKey: '', customPlaceName: null };
    function perfEvery() {}
    function laOnReady() {}
    function laOnLayers() {}

    THREE.Object3D.prototype.layers = { enable() {}, set() {} };
    THREE.BoxGeometry = class BoxGeometry {
      constructor(w, h, d) { this.parameters = { width: w, height: h, depth: d }; }
      dispose() {}
    };
    THREE.CylinderGeometry = class CylinderGeometry {
      constructor(rt, rb, h, seg) { this.parameters = { radiusTop: rt, radiusBottom: rb, height: h, radialSegments: seg }; }
      dispose() {}
    };
    THREE.PlaneGeometry = class PlaneGeometry {
      constructor(w, h) { this.parameters = { width: w, height: h }; }
      dispose() {}
    };
    THREE.MeshStandardMaterial = class MeshStandardMaterial {
      constructor(o = {}) { Object.assign(this, o); this.userData = {}; }
      dispose() {}
    };
    THREE.MeshBasicMaterial = class MeshBasicMaterial {
      constructor(o = {}) { Object.assign(this, o); this.userData = {}; }
      dispose() {}
    };
    THREE.PointLight = class PointLight extends THREE.Object3D {
      constructor(c, i, d, dec) { super(); this.color = c; this.intensity = i; this.distance = d; this.decay = dec; this.layers = { enable() {}, set() {} }; }
    };
  `);

  loadScript(ctx, 'js/latrain.js');
  loadScript(ctx, 'js/latrip.js');
  loadScript(ctx, 'js/lamap.js');
  loadScript(ctx, 'js/lastation.js');
  loadScript(ctx, 'js/findaway.js'); loadScript(ctx, 'js/lastationway.js');
  loadScript(ctx, 'js/labridge.js');
  loadScript(ctx, 'js/lacity.js');

  // (what stands on the forecourt, made by files this test does not load)
  runInCtx(ctx, `THREE.Shape = class Shape { moveTo() {} lineTo() {} }; THREE.ExtrudeGeometry = class ExtrudeGeometry extends THREE.BoxGeometry { rotateX() { return this; } }; for (const k of ['laCarModel', 'laPolSignNight', 'laTables', 'intChairLA', 'laMakeOrganicTree']) if (typeof globalThis[k] === 'undefined') globalThis[k] = () => new THREE.Group(); if (typeof LA_TABLE === 'undefined') globalThis.LA_TABLE = { cafe: { at: 1.1 } };`);

  runInCtx(ctx, `
    var recordedBoxes = [];
    var recordedCyls = [];
    var origBox = laBox, origCyl = laCyl;
    globalThis.laBox = function (parent, w, h, d, mat, x, y, z, opts = {}) {
      const m = origBox(parent, w, h, d, mat, x, y, z, opts);
      recordedBoxes.push({ parent, mesh: m, w, h, d, x, y, z, mat, opts });
      return m;
    };
    globalThis.laCyl = function (parent, r0, r1, h, mat, x, y, z, seg, opts = {}) {
      const m = origCyl(parent, r0, r1, h, mat, x, y, z, seg, opts);
      recordedCyls.push({ parent, mesh: m, r0, r1, h, x, y, z, mat, opts });
      return m;
    };
    globalThis.laMaterials = () => new Proxy({}, { get: (_t, k) => ({ name: String(k) }) });
    globalThis.laSignTexture = (text) => ({ signText: text });
    globalThis.laSignBack = m => m;
    globalThis.laPolNightMat = (W, o) => ({ ...o, name: 'nightMat' });
    globalThis.laPolSconce = () => {};
    globalThis.laPolRooftopUnits = () => {};
    globalThis.laBuildTicketMachine = () => {};
    globalThis.laBuildTunnelHill = () => {};   // (its mesh; its shape, laTunnelHill, is asked below)
    globalThis.laHallInside = function* () {};   // (its furniture: js/latowerrooms.js and js/lahollywood.js are not loaded here; tests/la-look-list.test.js)
    globalThis.laMergeStatic = () => {}; globalThis.laMergeStaticSteps = function* () {};

    var W = { group: new THREE.Group(), floors: new THREE.Group(), parts: {}, ticks: [], nightMats: [] };
    laRunAll(laBuildStation(W));
  `);
  return ctx;
}

describe('LA Valley Tunnel exit: hollow portal, sign orientation, and portalS timing', () => {
  it('the train clears the mouth and the bore of the Blender model, and the hill covers the bore', () => {
    const ctx = setupStationCtx();
    const j = runInCtx(ctx, `JSON.stringify({ H: LA_STATION_HALL, at: laHallAt(), por: laSheet(LA_PLAN.portal.px, LA_PLAN.portal.py), w: LA_CAR.w, top: LA_CAR.floor + LA_CAR.inside + LA_CAR.short,
      rail: [0, 10, 30, 60, 90].map(d => laRailYAt(LA_PLAN.portal.py + d / LA_K)), hill: [12, 30, 60, 90].map(d => Math.min(...[-3.2, 0, 3.2].map(dx => laTunnelHill(dx, d)))),
      ground: [2, 12, 30, 60, 90].map(d => { const z = laSheet(0, LA_PLAN.portal.py).z + d; return [-6.5, 0, 6.5].map(dx => laGroundLocal(laSheet(LA_PLAN.portal.px, 0).x + dx, z)); }),
      portalS: W.station.portalS, stopS: W.station.stopS, pz: laPathAt(W.line, W.station.portalS).z - LA_ORIGIN.z })`);
    const r = JSON.parse(j);
    assert.ok(Math.abs(r.at.x0 + r.H.portalX - r.por.x) < 0.15 && Math.abs(r.at.cz + r.H.portal - r.por.z) < 0.15, 'the model mouth stands where the line runs');
    assert.ok(Math.abs(r.pz - r.por.z) < 1, 'portalS is at the mouth');
    assert.ok(r.portalS > 60 && r.portalS < r.stopS);
    assert.ok(r.w / 2 < 3.2 - 0.07 && r.top < 6.4, 'the car fits the opening');
    r.hill.forEach((y, i) => assert.ok(y > r.rail[i + 1] + 6.6, `the hill over the bore: ${y}`));
    r.ground.slice(1).forEach((row, i) => row.forEach(y => assert.ok(y < r.rail[i + 1] - 0.4, `the ground under the rails in the tunnel: ${y}`)));
  });

  it('the line climbs no steeper than 6 in 100 and is level along the platforms', () => {
    const ctx = setupStationCtx();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { let worst = 0, level = true; const w = W.line; for (let s = 1; s < w.len; s++) { const a = laPathAt(w, s - 1), b = laPathAt(w, s); worst = Math.max(worst, Math.abs(b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) || 1)); } for (let s = W.station.stopS - 72.4; s <= W.station.stopS; s++) if (Math.abs(laPathAt(w, s).y - LA_RAIL_Y) > 1e-6) level = false; return { worst, level }; })())`));
    assert.ok(r.worst <= 0.0605, `steepest ${r.worst}`); assert.ok(r.level, 'the train stands level');
  });

  it('both outside stairs lead from the platform to the street, round everything that stands on the plaza', () => {
    const ctx = setupStationCtx();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const O = LA_ORIGIN, bad = [], ends = {};
      for (const [k, way] of Object.entries(W.station.outside)) { ends[k] = [way[0].y, way[way.length - 1]];
        for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i]; if (a.y > 0.2 && b.y > 0.2) continue; for (let t = 0; t <= 1; t += 0.02) { const x = a.x + (b.x - a.x) * t - O.x, z = a.z + (b.z - a.z) * t - O.z;
          W.walkBlocks.forEach(q => { if (Math.abs((q.x0 + q.x1) / 2 - (a.x - O.x)) < 1.9 && a.y > 0.2) return; if (x > q.x0 - 0.45 && x < q.x1 + 0.45 && z > q.z0 - 0.45 && z < q.z1 + 0.45) bad.push(k + ' ' + (x - laHallAt().x0).toFixed(1) + ',' + (z - laHallAt().cz).toFixed(1)); }); } } }
      return { bad: [...new Set(bad)].slice(0, 5), ends, street: W.station.street }; })())`));
    assert.deepEqual(r.bad, []); for (const k of ['stairA', 'stairB']) { assert.equal(r.ends[k][0], 9); assert.deepEqual(r.ends[k][1], r.street); }
  });

  it('starts LA arrival at the tunnel mouth and fades/stops LA departure inside the hollow bore', async () => {
    const ctx = setupStationCtx();
    const res = await runInCtx(ctx, `(async () => {
      const runs = [];
      const fades = [];
      const places = [];
      globalThis.scene = { add() {}, remove() {} };
      laWorld = W;
      globalThis.laTrainLights = () => {};
      globalThis.laTrainPlace = (_t, _p, s) => { places.push(s); };
      globalThis.laSeatFollow = () => {};
      globalThis.laKeloOnLayer = () => {};
      globalThis.laWait = async () => {};
      globalThis.laFade = async (on, label) => { fades.push({ on, label }); };
      globalThis.laRun = async (path, from, to, profile, onStep) => {
        runs.push({ from, to, profile });
        if (onStep) {
          for (const k of [0, 0.25, 0.5, 0.75, 1]) onStep(k, from + (to - from) * k);
        }
      };
      globalThis.laPlatformSide = () => -1;
      globalThis.laSetPhase = () => {};
      globalThis.laDoors = async () => {};
      globalThis.laAlight = async () => {};
      globalThis.laWalk = async () => {};
      globalThis.laLife = () => {};
      globalThis.laLifeStop = async () => true;
      globalThis.laBuyTicket = async () => {};
      globalThis.laBoard = async () => {};
      globalThis.laSceneExit = () => {}; globalThis.laSceneExitFrames = async () => {};
      globalThis.laArriveHome = async () => {};

      laTrip.train = { group: new THREE.Group(), cars: [] };
      await laArriveLA(W);
      const arrivePlace = places[0];
      const arriveRun = runs[0];

      laTrip.phase = 'la';
      laTrip.busy = false;
      const fadesBeforeRet = fades.length;
      await laTripReturn();
      const returnRun = runs[1];
      const returnFades = fades.slice(fadesBeforeRet);
      const trainLen = 2 * LA_CAR.len + LA_CAR.gap;
      return {
        portalS: W.station.portalS,
        stopS: W.station.stopS,
        trainLen,
        arrivePlace,
        arriveRun,
        returnRun,
        returnFades
      };
    })()`);

    // Arrival starts nose just past portal mouth while tail stays strictly inside hollow bore (> 0)
    assert.ok(Math.abs(res.arrivePlace - (res.portalS + 4)) < 1e-6, `arrive start should be portalS + 4 (${res.portalS + 4}), got ${res.arrivePlace}`);
    assert.ok(res.arrivePlace - res.trainLen > 0, 'rear of arriving train must remain inside the hollow tunnel bore (> 0)');
    assert.equal(res.arriveRun.from, res.arrivePlace);
    assert.equal(res.arriveRun.to, res.stopS);

    // Departure runs into the hollow bore (strictly > 0, never -40 past the back of the tunnel) and fades to black
    assert.equal(res.returnRun.from, res.stopS);
    assert.ok(res.returnRun.to > 0 && res.returnRun.to < res.portalS, `return endS (${res.returnRun.to}) must stay inside hollow bore (0 < endS < portalS)`);
    assert.ok(res.returnFades.some(f => f.on === true && /tunnel/i.test(f.label)), 'departure triggers tunnel fade');
  });
});

it('a blocked return stays in LA without walking into the station or buying a ticket', async () => {
  const ctx = setupStationCtx();
  const result = await runInCtx(ctx, `(async () => {
    laTrip.phase = 'la';
    laTrip.busy = false;
    laWorld = { station: { fromPlaza: [] } };
    laTrip.train = {};
    const calls = [];
    laLifeStop = async () => false;
    laLife = resume => calls.push(resume ? 'resume' : 'restart');
    laWalk = async () => calls.push('walk');
    laBuyTicket = async () => { calls.push('ticket'); throw Error('unexpected ticket'); };
    laTripAbortHome = () => calls.push('teleport');
    const ok = await laTripReturn();
    return [ok, laTrip.phase, laTrip.busy, ...calls];
  })()`);
  assert.deepEqual(Array.from(result), [false, 'la', false, 'resume']);
});
