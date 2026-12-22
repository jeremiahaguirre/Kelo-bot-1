'use strict';
// He sits down on a seat he made (js/shopmaker.js sitOnMadeSeat): set down, stepped to and sat on over time, and up again
// the same way; he was put on it, sitting, in one frame.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('no step of more than a hand\'s width on to the seat or off it', async () => {
  const { ctx, run } = loadBundle();
  await run(`(async () => {
    const at = []; let seatedAt = null;
    fetchFromStorehouse = async () => {}; buildCampfire3D = () => {}; pastimeFire = {}; obstacleClearAt = () => true; getAnalyticalGroundHeight = getIslandGroundHeight = () => 0.2;
    buildItemModel3D = () => ({ position: { set() {} }, rotation: { y: 0 }, parent: null }); lifeSize = o => o; setCarriedObject = () => {}; renderAllUI = savePersistentBrainState = () => {}; doWhenFree = () => {};
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; state.botRotY = 0; return true; };
THREE = { Vector3: class {}, Box3: class { setFromObject() { this.max = { y: 0.9 }; this.min = { y: 0.2 }; return this; } } };
    scene = { add() {}, remove() {} };
    keloTween = async (ms, fn) => { const n = Math.ceil(ms / 33); for (let i = 0; i <= n; i++) { fn(i / n); at.push([state.botPos.x, state.botPos.z, state.botRotY, makerSeat ? makerSeat.k : null]); } };
    setTimeout = (fn, ms) => { if (ms === 15000) seatedAt = [state.botPos.x, state.botPos.z, makerSeat.k]; fn(); return 0; };
    state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; state.unstoredItems = []; state.riding = null;
    const ok = await sitOnMadeSeat('A handmade wooden stool');
    globalThis.__s = JSON.stringify({ ok, at, seatedAt, seat: makerSeat });
  })()`);
  const r = JSON.parse(ctx.__s);
  assert.equal(r.ok, true);
  assert.equal(r.seatedAt[2], 1, 'seated while he sits there'); assert.equal(r.seat, null);
  const walk = r.at.filter(a => a[3] !== null);
  assert.ok(walk.length > 60);
  for (let i = 1; i < walk.length; i++) {
    const [a, b] = [walk[i - 1], walk[i]];
    assert.ok(Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.06 && Math.abs(b[2] - a[2]) < 0.25 && Math.abs(b[3] - a[3]) < 0.08, `step ${i}: ${JSON.stringify([a, b])}`);
  }
  assert.equal(walk[0][3], 0); assert.equal(walk[walk.length - 1][3], 0, 'standing again at the end');
});
