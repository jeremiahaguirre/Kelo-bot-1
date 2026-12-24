'use strict';
// BUG-533: the papers of the next board line machine lay at the Post Office until he happened to fetch mail
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('he goes for a machine\'s papers as for anything he waits for, and takes them first', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { const other = n => ({ id: 'm' + n, kind: 'request', name: 'Thing ' + n }), papers = { id: 'p', kind: 'linecrate', name: 'Papers: solder paste printer' };
    state.agenda = undefined; state.mailbox = [other(1)]; const without = agendaMailWaiting(); state.mailbox = [1, 2, 3, 4, 5].map(other).concat(papers); const waits = agendaMailWaiting(), opened = [];
    state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = false; directKeloToActivity = () => { state.targetPos = { ...TOWN_LOCATIONS.post_office }; }; waitForArrival = async () => { state.botPos = { x: TOWN_LOCATIONS.post_office.x, z: TOWN_LOCATIONS.post_office.z }; return true; };
    mailOfficeVisit = () => null; arrivalRadius = () => 1; mailKitReady = () => true; setCarriedObject = undefined; openParcel = async p => { opened.push(p.id); return true; }; finishMailDelivery = p => { state.mailbox = state.mailbox.filter(q => q !== p); }; renderAllUI = () => {}; putAwayItems = undefined;
    await pickUpMail('Test'); return JSON.stringify([without, waits, opened]); })()`));
  assert.equal(r[0], false); assert.equal(r[1], true); assert.equal(r[2][0], 'p'); assert.ok(r[2].length > 1);
});
test('BUG-536: a long job of building stops for them, and does not start before them; with the pad taken or after a walk for nothing it goes on', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { const why = () => megaWhyNotNow({ mega: { workedMs: 0 } }, Date.now()), out = []; state.mailbox = []; state.poCrate = null; state.activityCooldowns = {}; state.workshop.line = { reflow: { at: 'placed' }, pnp: { at: 'placed' }, paste: { at: 'placed' }, aoi: { at: 'asked', mail: 'p' } };
    out.push(/floor 2/.test(why())); state.mailbox = [{ id: 'p', kind: 'linecrate', name: 'Papers' }]; out.push(/floor 2/.test(why())); state.poCrate = { what: 'x' }; out.push(/floor 2/.test(why())); state.poCrate = null; coolDownActivity('mail'); out.push(/floor 2/.test(why()));
    return JSON.stringify(out); })()`));
  assert.deepEqual(r, [false, true, false, false]);
});
