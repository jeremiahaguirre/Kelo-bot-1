'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('vehicle-env: vehicleTerrainFactor terrain grip, slope & shoreline physics', () => {
  it('boosts speed on paved roads, slows off-road, uphill, and in shallow shoreline water', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/motion.js']);
    const res = runInCtx(ctx, `
      state.vehicles = [{ id: 'v1', name: 'Stand-up electric scooter', kind: 'scooter' }];
      state.riding = 'v1';
      state.ridingMode = 'land';
      let mockRoad = true;
      let mockHeight = () => 0.2;
      function tripOnRoad() { return mockRoad; }
      function getIslandGroundHeight(x, z) { return mockHeight(x, z); }

      const roadFlat = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockRoad = false;
      const offRoadFlat = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockHeight = (x, z) => (z > 0 ? 0.5 : 0.2);
      const uphill = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockHeight = () => -0.15;
      const shallowWater = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      ({ roadFlat, offRoadFlat, uphill, shallowWater })
    `);
    assert.ok(res.roadFlat > 1.05, 'paved road should boost speed');
    assert.ok(res.offRoadFlat < 0.85, 'off-road should slow small-wheeled scooter');
    assert.ok(res.uphill < res.offRoadFlat, 'uphill should be slower than flat off-road');
    assert.ok(res.shallowWater < res.offRoadFlat, 'shallow water should add extra drag');
  });
});

describe('vehicles: what a vehicle leaves in the scene goes with it', () => {
  it('releaseVehicleSceneExtras takes the headlight pool and wake rings out of the scene and disposes them', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    const r = runInCtx(ctx, `
      var removed = [], disposed = 0;
      scene = { remove: o => removed.push(o.name) };
      const part = name => ({ name, geometry: { dispose: () => disposed++ }, material: { dispose: () => disposed++ } });
      const m = {};
      const rs = { headPool: part('pool'), wakeRings: [{ mesh: part('ring') }] };
      vehicleRideStates.set(m, rs);
      releaseVehicleSceneExtras(m);
      ({ removed, disposed, pool: rs.headPool, rings: rs.wakeRings })
    `);
    assert.deepEqual([...r.removed].sort(), ['pool', 'ring']);
    assert.equal(r.disposed, 4);
    assert.equal(r.pool, null);
    assert.equal(r.rings, null);
  });

  it('a vehicle sunk in the Disposal Pit releases them too', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/disposal.js'), 'utf8');
    const sink = src.slice(src.indexOf('async function sinkVehicleIntoPit'), src.indexOf('async function disposeItem'));
    assert.match(sink, /releaseVehicleSceneExtras\(m\)[\s\S]*scene\.remove\(m\)/);
  });
});

describe('vehicles: lights at night', () => {
  it('the e-scooter he rides after dark has its headlight bright and a pool of light on the ground, not by day (BUG-20)', () => {
    const { loadBundle } = require('./bundle-sandbox');
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const V = { id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 40, z: 5, rotY: 0 }, m = new THREE.Group(), at = hour => {
        worldNow = () => ({ hour });
        for (let i = 0; i < 30; i++) { m.position.x += 0.1; t += 33; vehicleRideFrame(t); }
        const p = vehicleRideStateFor(m).headPool;
        return { light: m.userData.headlight.children[0].material.emissiveIntensity, pool: Boolean(p && p.visible) };
      };
      let t = 1000; vehHeadPoolPlace = () => {}; _vehEmitPuff = () => {};
      m.position.set(40, 0, 5); new THREE.Group().add(m); m.userData = { standRide: true, headlight: { children: [{ isMesh: true, material: { emissive: {} }, children: [] }] } };
      state.vehicles = [V]; state.riding = 'sc'; state.ridingMode = 'land'; vehicleMeshes.sc = m; scene = new THREE.Group();
      return JSON.stringify({ night: at(22), day: at(12) });
    })()`));
    assert.deepEqual(r, { night: { light: 2.4, pool: true }, day: { light: 1, pool: false } });
  });
  it('its light lies on the drawn road, crown and slope and all, not under it (BUG-20)', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js'], { THREE: require('../node_modules/three') });
    const r = JSON.parse(runInCtx(ctx, `(() => {
      keloFloorAt = (x, z) => 0.4 + 0.03 * x - 0.02 * (z - 5) * (z - 5);
      const p = vehHeadPoolMake(), out = []; vehHeadPoolPlace(p, 40, 5, 0.8, 0.6);
      const a = p.geometry.attributes.position, L = p.geometry.boundingSphere.radius;
      for (let k = 0; k < a.count; k++) out.push({ over: p.position.y + a.getY(k) - keloFloorAt(p.position.x + a.getX(k), p.position.z + a.getZ(k)), r: Math.hypot(a.getX(k), a.getY(k), a.getZ(k)) / L });
      return JSON.stringify(out);
    })()`));
    for (const q of r) assert.ok(Math.abs(q.over - 0.04) < 1e-3 && q.r < 1, JSON.stringify(q));
  });
});
