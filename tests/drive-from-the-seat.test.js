// Kelo-bot-1: a drive asked for while he sits in the vehicle already goes on from the seat (js/vehicles.js driveVehicleRun, BUG-781).
// Without the word `seated` it was sent off to the spot beside its own door while he climbed in a second time; each frame of that climb put him
// back, and as it ended the vehicle was 1.8 to 2.5 u on in one frame (pickup, go-kart).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const drive = async (setup, opts) => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, 'function renderAllUI() {} function renderVehicles3D() {} function scheduleReturnHome() {}');
  return JSON.parse(await runInCtx(ctx, `(async () => {
    const v = { id: 'd', name: 'A dump truck', kind: 'truck', x: 10, z: 4, rotY: 0, fuel: 100 }, asked = [];
    let climbs = 0, walks = 0, waits = 0; state.vehicles = [v];
    const start = vehClimbStart; vehClimbStart = function (q, dir) { if (dir === 'in') climbs++; return start.apply(this, arguments); };
    vehWaitClimb = async () => { if (!vehClimb) return; waits++; state.botPos = { ...vehClimb.to }; vehClimb = null; };
    keloWalkUpTo = async () => { walks++; state.botPos = { ...state.targetPos }; return true; };
    waitForDriveArrival = waitForArrival = async () => { asked.push([state.targetPos.x, state.targetPos.z]); state.botPos = { ...state.targetPos }; return true; };
    ${setup}
    let at = state.targetPos; Object.defineProperty(state, 'targetPos', { configurable: true, get: () => at, set: p => { at = p; asked.push([p.x, p.z]); } });
    const door = boardingSpot(v), r = await driveVehicle(v, { x: 30, z: 4 }, 'test', ${JSON.stringify(opts)});
    return JSON.stringify({ r, climbs, walks, waits, toDoor: asked.some(p => Math.hypot(p[0] - door.x, p[1] - door.z) < 0.3), riding: state.riding, end: state.botPos });
  })()`));
};
const SEATED = "state.riding = 'd'; state.ridingMode = 'land'; state.botPos = { x: 10, z: 4 }; state.botRotY = Math.PI / 2; state.targetPos = { x: 10, z: 4 };";

describe('a drive from the seat', () => {
  for (const [what, opts] of [['without a word that he sits', { stayIn: true }], ['told that he sits', { stayIn: true, seated: true }]]) it(`${what}: no walk to the door, no second climb, not sent to its own door`, async () => {
    const q = await drive(SEATED, opts);
    assert.deepEqual([q.r, q.climbs, q.walks, q.toDoor, q.riding], [true, 0, 0, false, 'd']);
    assert.ok(Math.hypot(q.end.x - 30, q.end.z - 4) < 1, JSON.stringify(q.end));
  });
  it('still climbing in: he is let into the seat first, then it drives', async () => {
    const q = await drive(SEATED + " vehClimb = { id: 'd', dir: 'in', from: { x: 10, z: 6 }, to: { x: 10, z: 4 }, t0: 0 };", { stayIn: true });
    assert.deepEqual([q.climbs, q.walks, q.waits], [0, 0, 1]);
  });
  it('from beside it he walks up and climbs in once, as ever', async () => {
    const q = await drive("state.riding = null; state.botPos = { x: 12, z: 9 }; state.targetPos = { x: 12, z: 9 };", { stayIn: true });
    assert.deepEqual([q.r, q.climbs, q.walks], [true, 1, 1]);
  });
});
