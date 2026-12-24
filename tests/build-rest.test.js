'use strict';
// BUG-531: a step of his airplane that came to nothing was tried again after 8 seconds: he rode to the hangar and back 48 times in two hours
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
test('a step that comes to nothing rests, longer each time, half an hour at most; one that works clears it', async () => {
  const r = JSON.parse(await run(`(async () => { let now = 1e12; const D = Date.now; Date.now = () => now; const p = {}, out = [];
    try { for (let i = 0; i < 6; i++) { await assemblyTry(p, async () => false); out.push((p.restUntil - now) / 60000, assemblyRests(p)); now = p.restUntil; out.push(assemblyRests(p)); }
      await assemblyTry(p, async () => 'curing'); out.push(p.missed); await assemblyTry(p, async () => true); out.push(p.missed, assemblyRests(p)); } finally { Date.now = D; } return JSON.stringify(out); })()`));
  assert.deepEqual(r, [4, true, false, 8, true, false, 16, true, false, 30, true, false, 30, true, false, 30, true, false, 6, 0, false]);
});
test('while it rests the build has no work for him, and his agenda waits for that time, not for a parts kit', async () => {
  const r = JSON.parse(await run(`(async () => { const p = { id: 'b', status: 'testing', waitingOn: 'a clear way to the build', restUntil: Date.now() + 5 * 60000, bom: { name: 'Airplane', subs: [] } }; activeBuild = () => p; buildProjectById = () => p; planeApart = undefined;
    agendaSyncBuild = () => {}; let w = null; agendaWait = (id, q) => { w = q; }; const none = assemblyWork(), said = await AGENDA_KINDS.build.resume({ id: 't', data: { buildId: 'b' }, steps: [] }); p.restUntil = 0; return JSON.stringify([none, said, w, typeof assemblyWork()]); })()`));
  assert.equal(r[0], null); assert.equal(r[1], 'waiting'); assert.equal(r[2].type, 'time'); assert.equal(r[2].label, 'a clear way to the build'); assert.equal(r[3], 'function');
});
