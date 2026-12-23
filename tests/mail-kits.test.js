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

// Closing the page saves what is there at that moment (js/agent.js, pagehide). Whatever he does after the count, reading it or carrying it to the hall, the parcel is out of
// the mailbox by then: farm and garage parcels lay there till he was done, and were counted a second time after the reload (found in play, 2026-12-23)
it('a reload in the middle counts no parcel twice, and one closed before the count loses nothing: every kind of parcel that is opened', () => {
  const r = JSON.parse(loadBundle().run(`(() => {
    savePersistentBrainState = savePersistentBrainStateNow = renderAllUI = showToast = renderBuildProjectsList = farmRenderImplements = () => {}; registerVehicle = n => { state.vehicles.push({ id: n, name: n }); };
    maintCarryToShop = () => new Promise(() => {});   // (looked at right after the opening began: he stands reading, or walks, and the page closes)
    state.requestsToUser = []; const F = farmState(), out = {}, name = n => state.belongings.filter(b => b.name === n).length + state.toolInventory.filter(t => t === n).length;
    const play = (key, parcel, count) => { state.mailbox = [parcel]; const before = count(), ready = mailKitReady(parcel), kept = state.mailbox.includes(parcel) && count() === before; openParcel(parcel); out[key] = { ready, kept, counted: count() - before, left: state.mailbox.length }; };
    const kit = (id, lines, more) => { state.requestsToUser.unshift({ id, category: 'joblist', title: 'List', lines: lines.map(l => ({ qty: 1, got: 0, ...l })), ...more }); return { id: 'm' + id, kind: 'jobkit', name: 'Kit', from: 'x', note: '', jobKit: { reqId: id, lines: lines.map(l => [l.id, l.qty || 1]) } }; };
    const G = Object.keys(RW_SUPPLIES)[0], per = FARM_SUPPLIES.seed_wheat.per, haul = k => (F.stock[k] || 0) + (farmToHaul()[k] || 0);
    play('seed', kit('a', [{ id: '1', fk: 'supply', key: 'seed_wheat', qty: 2 }], { farm: true }), () => haul('seed_wheat') / per);
    play('diesel', kit('b', [{ id: '1', fk: 'supply', key: 'diesel' }], { farm: true }), () => haul('diesel') / FARM_SUPPLIES.diesel.per);
    play('tractor', kit('c', [{ id: '1', fk: 'machine', key: 'tractor', name: 'T1' }], { farm: true }), () => name('T1'));
    play('plough', kit('d', [{ id: '1', fk: 'impl', key: 'plough', name: 'P1' }], { farm: true }), () => name('P1'));
    play('land dozer', kit('e', [{ id: '1', fk: 'rw', key: 'dozer', name: 'D1' }], { farm: true }), () => name('D1'));
    play('land saw', kit('f', [{ id: '1', fk: 'tool', key: 'x', name: 'S1' }], { farm: true }), () => name('S1'));
    play('garage', kit('g', [{ id: '1', fk: 'svc', key: 'Oil', name: 'Oil' }], { service: true }), () => { const L = maintLedgerOf('Oil'); return L.owned + L.carrying; });
    play('road', kit('h', [{ id: '1', key: G, supply: true }], {}), () => (rwState().stock[G] || 0) / RW_SUPPLIES[G].per);
    const bom = bomFromTemplate('gokart'), S = bom.subs[0], l = S.lines[0]; state.buildProjects = [{ id: 'p', bom, progress: {}, status: 'building' }];
    play('build parts', { id: 'mp', kind: 'parts', name: 'Parts', from: 'x', note: '', parts: { project: 'p', sub: S.key, lines: [[l.id, l.qty]] } }, () => (l.got || 0) / l.qty);
    play('workshop or chore thing', { id: 'mr', kind: 'request', name: 'A box of odd washers', category: 'material', from: 'x', note: '' }, () => name('A box of odd washers'));
    return JSON.stringify(out); })()`));
  for (const k in r) assert.deepEqual(r[k], { ready: true, kept: true, counted: k === 'seed' ? 2 : 1, left: 0 }, k);
  assert.equal(Object.keys(r).length, 10);
});
