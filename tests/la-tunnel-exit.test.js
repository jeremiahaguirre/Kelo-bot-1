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
  loadScript(ctx, 'js/lacity.js');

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
    globalThis.laHallInside = function* () {};   // (its furniture: js/latowerrooms.js and js/lahollywood.js are not loaded here; tests/la-look-list.test.js)
    globalThis.laMergeStatic = () => {}; globalThis.laMergeStaticSteps = function* () {};

    var W = { group: new THREE.Group(), floors: new THREE.Group(), parts: {}, ticks: [], nightMats: [] };
    laRunAll(laBuildStation(W));
  `);
  return ctx;
}

describe('LA Valley Tunnel exit: hollow portal, sign orientation, and portalS timing', () => {
  it('keeps the entire train envelope clear through the portal opening and hollow dark bore', () => {
    const ctx = setupStationCtx();
    const res = runInCtx(ctx, `(() => {
      const stGroup = W.group.children.find(c => c.name === 'la-station');
      const head = stGroup.children.find(c => c.name === 'la-tunnel-portal');
      const headBoxes = recordedBoxes.filter(b => b.parent === head);
      // Train clearance envelope in head-local frame: |x| <= 2.32 (LA_CAR.w/2), y in [porY, porY + 5.61], z in [-78, +0.8]
      const trainHalfW = LA_CAR.w / 2, trainBotY = LA_PORTAL_RAIL_Y, trainTopY = LA_PORTAL_RAIL_Y + LA_CAR.floor + LA_CAR.inside + 0.35;
      const blockers = headBoxes.filter(b => {
        const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2;
        const y0 = b.y - b.h / 2, y1 = b.y + b.h / 2;
        const z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
        return x1 > -trainHalfW && x0 < trainHalfW && y1 > trainBotY && y0 < trainTopY && z1 > -78 && z0 < 0.8;
      });
      const bulkhead = headBoxes.find(b => b.z < -80 && b.w >= 6 && b.h >= 6);
      const deck = headBoxes.find(b => b.w >= 16 && b.z < -10 && Math.abs((b.y + b.h / 2) - 0.42) < 0.05);
      const sign = head.children.find(c => c.material && c.material.map && c.material.map.signText === 'VALLEY TUNNEL');
      const beacons = recordedCyls.filter(c => c.parent === head && Math.abs(c.r0 - 0.2) < 0.01);
      const portalPt = laPathAt(W.line, W.station.portalS);
      const expectedPor = laSheet(LA_PLAN.portal.px, LA_PLAN.portal.py);
      return {
        hasHead: Boolean(head),
        headRotY: head ? head.rotation.y : null,
        blockerCount: blockers.length,
        hasBulkhead: Boolean(bulkhead),
        hasEmbankmentDeck: Boolean(deck),
        signZ: sign ? sign.position.z : null,
        signRotY: sign ? sign.rotation.y : null,
        beaconZs: beacons.map(b => b.z),
        portalS: W.station.portalS,
        stopS: W.station.stopS,
        portalZErr: Math.abs(portalPt.z - (LA_ORIGIN.z + expectedPor.z))
      };
    })()`);

    assert.equal(res.hasHead, true, 'la-tunnel-portal group exists');
    assert.equal(res.blockerCount, 0, 'no solid wall or dark block may obstruct the train envelope through the tunnel portal or bore');
    assert.equal(res.hasBulkhead, true, 'far end of hollow tunnel bore is sealed past z = -80');
    assert.equal(res.hasEmbankmentDeck, true, 'embankment deck caps the buried tunnel flush with cutting top');
    // For head.rotation.y === PI (northbound), local +z is north (facing LA Station)
    assert.ok(Math.abs(res.headRotY - Math.PI) < 0.05, `expected northbound head.rotation.y ≈ PI, got ${res.headRotY}`);
    assert.ok(res.signZ > 0.8, `VALLEY TUNNEL sign must be on north (+z) face of headwall, got z=${res.signZ}`);
    assert.equal(res.signRotY, 0, 'VALLEY TUNNEL sign must face north (+z local -> -Z world toward LA Station)');
    assert.equal(res.beaconZs.length, 2);
    for (const bz of res.beaconZs) assert.ok(bz > 0.8, `warning beacon must sit on north (+z) face, got z=${bz}`);
    assert.ok(res.portalS > 60 && res.portalS < res.stopS, `portalS (${res.portalS}) must sit between tunnel start (0) and stopS (${res.stopS})`);
    assert.ok(res.portalZErr < 1.0, `portalS must match portal mouth Z within 1 u, got err ${res.portalZErr}`);

    // Terrain height across the full cutting & ground-grid margin (+-6.5 u around track centerline) must stay below rail top
    const groundOk = runInCtx(ctx, `(() => {
      for (const py of [LA_PLAN.portal.py - 40, LA_PLAN.portal.py - 12, LA_PLAN.portal.py, LA_PLAN.portal.py + 20]) {
        const cx = laSheet(laTrackCx(py), py).x, z = laSheet(0, py).z, railY = laRailYAt(py);
        for (const dx of [-6.5, -3.5, 0, 3.5, 6.5]) {
          const gy = laGroundLocal(cx + dx, z);
          if (gy > railY - 0.4) return { ok: false, py, dx, gy, railY };
        }
      }
      return { ok: true };
    })()`);
    assert.equal(groundOk.ok, true, `terrain must stay below rail top across tunnel mouth & cutting: ${JSON.stringify(groundOk)}`);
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
