'use strict';
// js/postoffice.js mailKitReady: a parcel for a farm list or for the garage is one he may open, whatever is in it; one that does not fit its list stays where it is
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const ready = body => JSON.parse(loadBundle().run(`(() => { state.requestsToUser = []; savePersistentBrainState = renderAllUI = showToast = () => {};
  const kit = (lines, send = lines.map(l => [l.id, 1]), more = { farm: true }) => { state.requestsToUser.unshift({ id: 'r', category: 'joblist', title: 'Farm list: x', lines: lines.map(l => ({ qty: 1, ...l })), ...more }); return { kind: 'jobkit', name: 'Kit', jobKit: { reqId: 'r', lines: send } }; };
  return JSON.stringify(${body}); })()`));
it('every kind of line of a farm list, a road list and a garage list', () => {
  const r = ready(`{ seed: mailKitReady(kit([{ id: 'a', fk: 'supply', key: 'seed_wheat' }])), tractor: mailKitReady(kit([{ id: 'a', fk: 'machine', key: 'tractor' }])), plough: mailKitReady(kit([{ id: 'a', fk: 'impl', key: 'plough' }])), part: mailKitReady(kit([{ id: 'a', fk: 'part', key: 'x' }])),
    saw: mailKitReady(kit([{ id: 'a', fk: 'tool', key: 'x' }])), dozer: mailKitReady(kit([{ id: 'a', fk: 'rw', key: 'dozer' }])), garage: mailKitReady(kit([{ id: 'a', fk: 'svc', key: 'Oil' }], undefined, {})), road: mailKitReady(kit([{ id: 'a', key: 'dozer' }], undefined, {})), gravel: mailKitReady(kit([{ id: 'a', supply: true, key: Object.keys(RW_SUPPLIES)[0] }], undefined, {})) }`);
  for (const k in r) assert.equal(r[k], true, k);
});
it('what is not on its list, too much of it, the same line twice or an unknown supply is not opened', () => {
  const r = ready(`{ other: mailKitReady(kit([{ id: 'a', fk: 'impl', key: 'plough' }], [['b', 1]])), much: mailKitReady(kit([{ id: 'a', fk: 'impl', key: 'plough' }], [['a', 2]])), twice: mailKitReady(kit([{ id: 'a', fk: 'impl', key: 'plough' }], [['a', 1], ['a', 1]])), unknown: mailKitReady(kit([{ id: 'a', fk: 'supply', key: 'nothing' }])), gear: mailKitReady(kit([{ id: 'a', key: 'nothing' }], undefined, {})) }`);
  for (const k in r) assert.equal(r[k], false, k);
});
