'use strict';
// BUG-597: the ramp the dump truck backs up to tip straight into the crusher's hopper (js/quarryramp.js, assets/models/vehicles/quarryramp.glb), measured on the models that are drawn.
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { read, shapes } = require('./machine-attach.js'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), J = s => JSON.parse(run(`JSON.stringify(${s})`)), U = 1.6, glb = f => { const r = read(path.join(__dirname, '../assets/models/vehicles', f)); r.updateMatrixWorld(true); return r; };
run('state.quarry = { ...quarryDefaultState(), stage: 5, face: 4, shifts: 3 }; state.vehicles = []');
const R = J('quarryRamp()'), W = J('QUARRY_RAMP'), H = J('QUARRY_HOPPER'), up = W.top;   // up: how high the truck stands, metres over the yard the crusher stands on
// metres along the ramp (the hopper's way positive, 0 at its edge) of a point x of the truck, of the crusher
const ofTruck = x => (R.truck - R.x) / U - x, ofCrusher = x => (R.cx - R.x) / U + x;
const truck = tip => { const r = glb('dumptruck.glb'), bed = r.getObjectByName('bed'); bed.rotation.z = tip; r.updateMatrixWorld(true); return shapes(r).map(s => ({ name: s.name, x0: ofTruck(s.hi[0]), x1: ofTruck(s.lo[0]), y0: s.lo[1] + up, y1: s.hi[1] + up, z: Math.max(Math.abs(s.lo[2]), Math.abs(s.hi[2])) })); };

describe('the ramp to the crusher', () => {
  it('is there with the crusher, 15 % and no steeper, from the yard to its level end, and wheels and feet stand on it', () => {
    run('state.quarry.stage = 3'); assert.equal(run('quarryRamp()'), null); run('state.quarry.stage = 5');
    const y = x => run(`quarryFloorAt(${x}, ${R.z})`), top = R.y + W.top * U;
    assert.ok(Math.abs(y(R.x - 1) - top) < 1e-6); assert.ok(Math.abs(y(R.foot + 0.01) - R.y) < 0.01); assert.equal(run(`quarryRampAt(${R.x - 5}, ${R.z + 9})`), null);
    for (let x = R.foot + 1; x < R.x; x += 1) assert.ok(y(x) - y(x - 0.99) >= -1e-9 && y(x) - y(x - 0.99) <= 0.15 * 0.99 + 1e-6, 'grade at ' + x);
    assert.ok(Math.abs(run(`wheelFloorAt(${R.x - 5}, ${R.z})`) - top) < 1e-6); assert.ok(Math.abs(run(`getAnalyticalGroundHeight(${R.foot}, ${R.z})`) - R.y) < 0.1, 'its foot is on the yard');
  });
  it('the truck stands on it with its last tyres against the timber, a hand from the walls, and touches neither the head wall nor the hopper, tray down or up', () => {
    const wall = shapes(glb('quarryramp.glb')), rim = shapes(glb('crusher.glb')).map(s => ({ x0: ofCrusher(s.lo[0]), x1: ofCrusher(s.hi[0]), y0: s.lo[1], y1: s.hi[1] })).filter(s => s.x0 < 5);
    assert.ok(wall.length && rim.length); assert.ok(Math.abs(Math.min(...rim.map(s => s.x0)) - W.gap) < 0.03, 'the hopper is ' + Math.min(...rim.map(s => s.x0)));
    for (const tip of [0, 0.85]) for (const s of truck(tip)) {
      assert.ok(s.z < W.half - 0.3 || s.y0 > 3.35 && s.z < W.half - 0.2, `${s.name}: ${s.z} beside the wall`);
      if (/^wheel_R2/.test(s.name)) assert.ok(s.x1 < -0.1, 'its tyres are on the ramp: ' + s.x1);
      if (s.x1 > W.gap - 0.02 && !/^bed/.test(s.name)) assert.ok(s.y0 > 3.4, `${s.name} over the rim: ${s.y0}`);
    }
  });
  it('the tray, up, opens over the hopper: its edge past the rim and above it', () => {
    const bed = truck(0.85).filter(s => /^bed/.test(s.name)); assert.ok(Math.max(...bed.map(s => s.x1)) > W.gap + 0.5); assert.ok(Math.min(...bed.map(s => s.y0)) > 3.4, 'lowest ' + Math.min(...bed.map(s => s.y0)));
  });
  it('the rock in the hopper goes down as the crusher eats it, inside its walls all the way', () => {
    run('state.quarry.crush = { tipped: Date.now(), until: 0 }'); assert.equal(run('shotRockLevel()'), 1);
    run('state.quarry.crush.until = Date.now() + worldHoursMs(QUARRY_CRUSH_GAME_H) / 2'); assert.ok(Math.abs(run('shotRockLevel()') - 0.5) < 0.01);
    run('state.quarry.crush = null'); assert.equal(run('shotRockLevel()'), 0); let was = 9;
    for (const k of [1, 0.7, 0.4, 0.1]) { const P = J(`shotRockFeedPose(${k})`); assert.ok(P.y < was && P.y > H.low - 0.01 && P.y < H.top); was = P.y; assert.ok(P.x - P.long / 2 > H.x[0] - 0.02 && P.x + P.long / 2 < H.x[1] + 0.12, JSON.stringify(P)); assert.ok(P.half <= H.half[0]); }
  });
  it('a truck an old save left where the ramp is now stands at its foot, nothing else is moved', () => {
    run("state.vehicles = [{ id: 't', kind: 'truck', name: 'A dump truck', x: -198, z: -205, rotY: 0, load: 0 }, { id: 'e', kind: 'excavator', name: 'A KX308 excavator', x: -231, z: -231, rotY: 2.3 }]; quarryRampClear()");
    const [t, e] = J('state.vehicles'); assert.ok(Math.hypot(t.x - R.yard, t.z - R.z) < 0.01 && Math.abs(t.rotY - Math.PI) < 1e-9); assert.deepEqual([e.x, e.z], [-231, -231]); run('state.vehicles = []');
  });
  it('backing up: from off its line and heading he is straight before the walls, and never jumps', () => {
    const P = J(`(() => { const R = quarryRamp(), f = { x: R.yard + 1, z: R.z + 0.5, h: Math.PI * 1.5 + 0.07 }, w = quarryRampWay(f, R.truck, R, true); return Array.from({ length: 401 }, (_, i) => w.at(i / 400)); })()`);
    assert.ok(Math.abs(P[0].x - R.yard - 1) < 1e-9 && Math.abs(P[0].z - R.z - 0.5) < 1e-9 && Math.abs(P[400].x - R.truck) < 1e-6);
    P.forEach((p, i) => { assert.ok(Math.abs(p.z - R.z) + Math.abs(p.h - Math.PI * 1.5) * 3.7 * U < (W.half - 1.31) * U, `its corner at the walls: ${p.z - R.z}, ${p.h}`); if (i) assert.ok(Math.abs(p.x - P[i - 1].x) < 0.3 && Math.abs(p.h - P[i - 1].h) < 0.03); });
  });
});
