'use strict';
// BUG-572: what he leaves beside his own road is out of the machines' way, and he is not shut in there
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const SET = `worldObstacles = []; state.vehicles = []; state.riding = null; pointBlocked = () => false; obstacleClearAt = () => true; keloFloorAt = () => 1; snowUnderRoof = () => false; gearClearOfVehicles = () => true;`;
it('his snowshoes never stand on the road he is building or where his machines pass beside it; a finished road is no matter', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { ${SET} const e = { type: 'road', pro: true, stage: 'raked', width: 5.6, x: 40, z: -60, toX: 70, toZ: -60 }; state.worldEdits = [e];
    const at = z => { const s = gearWallSpot({ x: 55, z }, {}); return s && segDist(s.x, s.z, e); }; const out = [at(-60), at(-56), at(-53)]; e.stage = null; out.push(at(-60)); return JSON.stringify(out); })()`));
  r.slice(0, 3).forEach(d => assert.ok(d >= 7.3, 'off the road ' + r)); assert.ok(r[3] < 3, 'done ' + r);
});
it('the machine that shuts him in is found, and only when there is no other way out', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => { ${SET} state.botPos = { x: 0, z: -60 }; state.vehicles = [{ id: 'm', name: 'A mixer' }, { id: 'far', name: 'A truck' }];
    worldObstacles = [{ parkedMachine: 'm', x: 3, z: -60 }, { x: -3, z: -60, wall: true }, { parkedMachine: 'far', x: 50, z: -60 }]; obstacleProbe = (o, x, z) => ({ d: Math.hypot(o.x - x, o.z - z) - 1 });
    let need = L => L.some(o => o.parkedMachine === 'm') && L.some(o => o.wall); findPath = () => { currentPathPartial = need(worldObstacles); return []; };
    const a = rwShutInBy(), n = worldObstacles.length; need = () => false; const b = rwShutInBy(); need = L => L.some(o => o.wall); const c = rwShutInBy(); return JSON.stringify([a && a.id, n, b, c]); })()`));
  assert.deepEqual(r, ['m', 3, null, null]);
});
