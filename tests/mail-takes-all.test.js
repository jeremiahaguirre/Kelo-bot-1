'use strict';
// He goes for the mail when there is something he can take, once, and takes all of it. Before: papers of a machine that could not be opened (a crate stood on
// the pad) were taken up first and ended every trip: 17 times for nothing on seed 7, the box full, 20 answers turned away
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return run(`(async () => { const thing = n => ({ id: 'm' + n, kind: 'request', name: 'Thing ' + n }), opened = []; let walks = 0;
  state.agenda = undefined; state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = false; state.poCrate = null; showToast = savePersistentBrainState = renderAllUI = () => {}; putAwayItems = undefined; setCarriedObject = undefined; mailOfficeVisit = () => null; arrivalRadius = () => 1;
  directKeloToActivity = () => { walks++; state.targetPos = { ...TOWN_LOCATIONS.post_office }; }; waitForArrival = async () => { state.botPos = { x: TOWN_LOCATIONS.post_office.x, z: TOWN_LOCATIONS.post_office.z }; return true; };
  const real = openParcel; openParcel = async p => { if (p.kind === 'linecrate') { const r = await real(p); if (r !== false) opened.push(p.id); return r; } if (p.bad) { if (p.bad === 'throw') throw new Error('x'); return false; } opened.push(p.id); return true; }; const ids = () => state.mailbox.map(m => m.id);
  state.workshop.line = { reflow: { at: 'placed' }, pnp: { at: 'placed' }, paste: { at: 'placed' }, aoi: { at: 'asked', mail: 'p' } }; const papers = { id: 'p', kind: 'linecrate', name: 'Papers' };
  ${body} })()`).then(JSON.parse); };
test('papers that have to wait hold nothing else up, and he does not go for them alone; once the pad is free he does', async () => {
  const r = await play(`state.poCrate = { what: 'x' }; state.mailbox = [1, 2, 3, 4, 5, 6, 7].map(thing).concat(papers); const first = await pickUpMail(), left = ids(), chance = mailPickupChance(), waits = agendaMailWaiting(), again = await pickUpMail(), w = walks; state.poCrate = null; const open = agendaMailWaiting(); await pickUpMail();
    return JSON.stringify({ first, left, chance, waits, again, w, open, opened, now: ids() });`);
  assert.deepEqual(r, { first: true, left: ['p'], chance: 0, waits: false, again: false, w: 1, open: true, opened: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'p'], now: [] });
});
test('a parcel that will not open, or goes wrong, stays and rests an hour of his day; the rest is taken', async () => {
  const r = await play(`state.mailbox = [{ ...thing(1), bad: 1 }, thing(2), { ...thing(3), bad: 'throw' }, thing(4)]; await pickUpMail(); const left = ids(), again = await pickUpMail(), w = walks, D = Date.now; Date.now = () => D() + 1800001; const later = mailToTake().length; Date.now = D; return JSON.stringify({ left, opened, again, w, later });`);
  assert.deepEqual(r, { left: ['m1', 'm3'], opened: ['m2', 'm4'], again: false, w: 1, later: 2 });
});
test('the list of a kit that lies at the Post Office is kept, however many letters come after it', () => {
  const { run } = loadBundle(), r = JSON.parse(run(`(() => { showToast = renderAllUI = () => {}; state.mailbox = []; state.requestsToUser = [{ id: 'jl', category: 'joblist', icon: '🛫', title: 'Runway list', fulfilled: false, lines: [{ id: 's0', key: Object.keys(RW_SUPPLIES)[0], supply: true, name: 'x', qty: 5 }] }];
    sendRoadworkList('jl'); for (let i = 0; i < 30; i++) state.requestsToUser.unshift({ id: 'q' + i, title: 't', question: 'q', fulfilled: true }); savePersistentBrainStateNow(); const kept = state.requestsToUser.some(r => r.id === 'jl'), ready = mailKitReady(state.mailbox[0]); state.mailbox = []; savePersistentBrainStateNow(); return JSON.stringify([kept, ready, state.requestsToUser.some(r => r.id === 'jl')]); })()`));
  assert.deepEqual(r, [true, true, false]);
});
