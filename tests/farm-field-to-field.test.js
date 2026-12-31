'use strict';
// With the drill still on from the south field he drove straight at the north one: its end caught the parked combine by 0.1 u, he backed off and tried the same line
// again for fifty minutes, and began that field seven times in an evening. Field to field beside the yard goes by the planned way now (js/farmshunt.js)
const { it } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx } = require('./harness');
const FILES = ['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmshunt.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'];
const make = () => createGameContext(FILES, { parkingSlotsFor: () => [], worldObstacles: [], KELO_RADIUS: 0.6, manWrap: a => Math.atan2(Math.sin(a), Math.cos(a)) });
const setup = 'state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[0], y: 0 }; const P = (x, z) => ({ x, z }), S = P(445, -120), N = P(439, -246);';
it('from one field\'s west end to another\'s is along the yard; over a field, or a few metres on, is not', () => {
  const r = JSON.parse(runInCtx(make(), `(() => { ${setup} return JSON.stringify([farmAlongYard(S, N), farmAlongYard(N, S), farmAlongYard(S, P(617, -246)), farmAlongYard(N, P(445, -259)), farmAlongYard(P(560, -120), N)]); })()`));
  assert.deepEqual(r, [true, true, false, false, false]);
});
it('there he takes the planned way, then the road\'s edge on the fields\' side, 8 m short of where he turns in', async () => {
  const r = JSON.parse(await runInCtx(make(), `(async () => { ${setup} manState = { traj: null }; const v = { id: 't', kind: 'farmtractor' }; state.farm.hitch = { vid: 't', impl: 'drill' }; state.botPos = S; state.riding = 't'; drvRiding = () => ({ v, turnR: 8 });
    farmToolOn = () => true; farmGuide = async () => ({ G: { cols: 9 }, far: [1, 1], at: () => 0, mid: () => S }); const log = []; farmToolRoute = async (me, to) => { log.push('plan'); return Object.assign([P(445, -182)], { out: true }); }; farmFollow = async (v, a) => { state.botPos = { ...a }; log.push('follow'); return true; }; farmDrive = async (v, q) => { log.push(farmLocalOf(q.x, q.z)); return true; };
    const got = await farmToolDrive(v, N); return JSON.stringify({ log, got, n: farmLocalOf(N.x, N.z).dm }); })()`));
  assert.deepEqual(r.log.slice(0, 2), ['plan', 'follow']); assert.ok(Math.abs(r.log[2].xm - 77.6) < 0.01 && Math.abs(r.log[2].dm - (r.n - 8)) < 0.01, JSON.stringify(r)); assert.equal(r.got, false);
});
it('from one headland to another by a way that never meets the yard: an ordinary drive, not the same leg to the same place without end', async () => {
  const r = JSON.parse(await runInCtx(make(), `(async () => { ${setup} manState = { traj: null }; const v = { id: 't', kind: 'farmcombine' }; state.botPos = S; state.riding = 't'; drvRiding = () => ({ v, turnR: 8 }); farmToolOn = () => true;
    // (the squares in one row from S to N, none of them in the yard or on its road)
    const K = 60, mid = i => P(S.x + (N.x - S.x) * i / K, S.z + (N.z - S.z) * i / K); farmInYard = farmOnFieldRoad = () => false; farmGuide = async (a, b) => { const g = Math.round((b.z - S.z) / (N.z - S.z) * K); return { G: { cols: 1000 }, far: Object.assign([], Object.fromEntries(Array.from({ length: K + 1 }, (_, i) => [i, Math.abs(g - i)]))), at: q => Math.round((q.z - S.z) / (N.z - S.z) * K), mid }; };
    let legs = 0; farmDrive = async (v, q, ...a) => { if (++legs > 5) return true; await farmToolDrive(v, q); return true; }; farmToolRoute = async () => false; const got = await farmToolDrive(v, N); return JSON.stringify({ got, legs }); })()`));
  assert.equal(r.got, false); assert.ok(r.legs < 2, 'legs ' + r.legs);
});
