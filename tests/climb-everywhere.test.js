'use strict';

// He climbs in and out physically everywhere, not only in driveVehicle (js/vehicles.js vehClimbIn/vehClimbOut):
// the farm's board/unboard (js/farm.js), and the rowboat coming into its bay at the dock (goBoating) were set into
// the seat or onto the door spot / dock in one go (coordinator, round 10 list: earthworks, farm, low-loader, dock).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const FRAMES = `
      renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true;
      keloSitPose = () => 0; keloAction = () => {}; keloVehicleBank = () => 0; keloSteeringWheelOf = () => null; if (!keloGroup) keloGroup = new THREE.Group();
      worldObstacles.length = 0; keloClip.cur = null;
      let ms = 0; driveGameMs = () => ms;
      var log = []; let prev = null;
      var frame = () => {
        ms += 1000 / 60;
        try { updateVehicles(ms / 1000); } catch (e) { log.err = log.err || String(e.stack).split(String.fromCharCode(10)).slice(0, 3).join(' < '); }
        const p = state.botPos; if (prev) log.push(Math.hypot(p.x - prev.x, p.z - prev.z)); prev = { x: p.x, z: p.z };
      };
      setTimeout = f => { Promise.resolve().then(() => { frame(); f(); }); return 0; };
      keloNextFrame = () => new Promise(r => setTimeout(r, 16));
      performance.now = () => ms;
      frame();
`;

describe('climbing in and out everywhere: no jump', () => {
  it('the farm tractor: on and off along the climb', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${FRAMES}
      const v = { id: 'tr', name: 'A row-crop tractor', kind: 'tractor', x: 0, z: 0, rotY: 0, fuel: 100 };
      const m = new THREE.Group(); m.userData.seat = { x: 0.4, y: 1.5, z: 0 }; vehicleMeshes.tr = m;
      state.vehicles = [v]; state.riding = null;
      const b = boardingSpot(v); state.botPos = { ...b }; state.targetPos = { ...b }; prev = { ...b };
      farmGo = async () => true;
      const on = await farmBoard(v);
      const seated = { ...state.botPos }, riding = state.riding;
      await farmUnboard(v);
      return JSON.stringify({ err: log.err || null, on, seated, riding, after: state.botPos, b, maxStep: Math.max(...log), frames: log.length });
    })()`));
    assert.equal(r.err, null, r.err);
    assert.equal(r.on, true);
    assert.equal(r.riding, 'tr');
    assert.ok(Math.hypot(r.seated.x, r.seated.z) < 0.01, 'in its place: ' + JSON.stringify(r.seated));
    assert.ok(Math.hypot(r.b.x, r.b.z) > 1.5, 'the door spot is away from its place: ' + JSON.stringify(r.b));
    assert.ok(r.maxStep < 0.2, 'largest move in a frame ' + r.maxStep.toFixed(3) + ' u (' + r.frames + ' frames)');
    assert.ok(Math.hypot(r.after.x - r.b.x, r.after.z - r.b.z) < 0.01, 'out beside the door: ' + JSON.stringify(r));
  });

  it('the rowboat at the dock: rowed into its bay and turned there, then he climbs out onto the dock', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${FRAMES}
      const boat = { id: 'bt', name: 'A wooden rowboat', kind: 'boat', x: 0, z: 0, rotY: 0, fuel: 100 };
      const m = new THREE.Group(); vehicleMeshes.bt = m;
      state.vehicles = [boat];
      lakeFrozen = () => false; boatOnLand = () => false; boatPierStanding = () => false;
      const bay = homeBayFor(boat) || { x: DOCK_SLOTS[0][0], z: DOCK_SLOTS[0][1], rotY: BOAT_ROT_Y };
      // out on the lake, then rowing home: he arrives 0.5 u off the bay, facing across it
      driveVehicle = async () => { state.riding = boat.id; state.ridingMode = 'water'; state.botPos = { x: bay.x + 3, z: bay.z + 8 }; state.botRotY = (bay.rotY || 0) + Math.PI / 2 + 1.4; prev = { ...state.botPos }; return true; };
      waitForArrival = async () => { const t = state.targetPos; state.botPos = { x: t.x + 0.4, z: t.z + 0.3 }; prev = { ...state.botPos }; return true; };
      let rot = [];
      const meshRot = () => rot.push(m.rotation.y);
      const fr = frame; frame = () => { fr(); meshRot(); };
      const ok = await goBoating('test');
      const yaw = rot.slice(1).map((y, i) => Math.abs(Math.atan2(Math.sin(y - rot[i]), Math.cos(y - rot[i]))));
      return JSON.stringify({ err: log.err || null, ok, maxStep: Math.max(...log), maxYaw: Math.max(0, ...yaw), boat: [boat.x, boat.z, boat.rotY], bay, bot: state.botPos, spot: boardingSpot(boat), riding: state.riding });
    })()`));
    assert.equal(r.err, null, r.err);
    assert.equal(r.ok, true, JSON.stringify(r));
    assert.ok(r.maxStep < 0.2, 'largest move in a frame ' + r.maxStep.toFixed(3) + ' u');
    assert.ok(r.maxYaw < 0.1, 'the boat turns into its bay a little a frame: ' + r.maxYaw.toFixed(3));
    assert.ok(Math.hypot(r.boat[0] - r.bay.x, r.boat[1] - r.bay.z) < 0.01, JSON.stringify(r));
    assert.ok(Math.hypot(r.bot.x - r.spot.x, r.bot.z - r.spot.z) < 0.01, 'on the dock beside it: ' + JSON.stringify(r));
    assert.equal(r.riding, null);
  });
});
