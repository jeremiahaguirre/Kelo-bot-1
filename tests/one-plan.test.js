'use strict';
// One plan of his own at a time in the Workshop too: what he asked supplies for is made first when they come, and until then he plans nothing else that needs asking for
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
test('Workshop: one machine waits for its supplies, no second is planned; it comes first when they are here; after a day unanswered, or three failures, it is let go', () => {
  const r = JSON.parse(loadBundle().run(`(() => { savePersistentBrainState = renderAllUI = showToast = () => {}; keloInventoryCrowded = keloRequestsCapped = garageServiceDue = forkliftOnMyOwn = undefined; forkliftWanted = undefined; machineKnown = k => k !== 'lathe';
    const w = workshopState(), out = {}, asked = new Set(), has = new Set(['fdm']); w.queue = []; w.log = []; missingSupplies = d => has.has(d.key) ? [] : ['s-' + d.key]; supplyAwaited = k => asked.has(k); requestSupplies = (d, m) => m.forEach(k => asked.add(k)); let ran = []; let good = true; runMachineJob = k => { ran.push(k); return good; };
    const many = n => { const s = new Set(); for (let i = 0; i < n; i++) { const p = pickWorkshopActivity(); s.add(p && p.key); } return [...s]; }; out.before = many(300).length > 3;
    for (let i = 0; i < 300; i++) workshopOnMyOwn(); const planned = w.plan && w.plan.key; out.planned = Boolean(planned); out.asked = asked.size; out.made = [...new Set(ran)]; out.only = many(200);
    has.add(planned); out.first = pickWorkshopActivity().key === planned; ran = []; workshopOnMyOwn(); out.done = [ran[0] === planned, Boolean(w.plan)];
    has.delete(planned); w.plan = { key: planned, at: Date.now() - 25 * wsWorldHourMs() }; out.old = [wsPlanOpen(), Boolean(w.plan)]; w.plan = { key: 'gone', at: Date.now() }; out.gone = wsPlanOpen();
    has.add(planned); w.plan = { key: planned, at: Date.now() }; good = false; for (let i = 0; i < 3; i++) workshopOnMyOwn(); out.tries = wsPlanOpen();
    has.delete(planned); w.plan = { key: planned, at: Date.now() }; w.queue = [{ id: 'q', machine: 'haasvs1', job: { make: 'x' }, status: 'queued', priority: 'normal' }]; out.order = pickWorkshopActivity().queueId; return JSON.stringify(out); })()`));
  assert.deepEqual(r, { before: true, planned: true, asked: 1, made: ['fdm'], only: ['fdm'], first: true, done: [true, false], old: [null, false], gone: null, tries: null, order: 'q' });
});
test('painting: a picture that waits for its paints is not replaced by a hobby\'s', () => {
  const r = JSON.parse(loadBundle().run(`(() => { savePersistentBrainState = () => {}; paintReadyMedia = () => []; const did = []; paintPicture = m => { did.push(m); return true; }; const other = Object.keys(PAINT_MEDIA).find(k => k !== 'watercolour'); paintMediumOf = () => other;
    state.paintPlan = { id: 'a', medium: 'watercolour', for: 'Ann' }; const a = paintFromHobby({ tool: 'x' }); state.paintPlan = null; const b = paintFromHobby({ tool: 'x' }); return JSON.stringify([a, b, did.length]); })()`));
  assert.deepEqual(r, [false, true, 1]);
});
