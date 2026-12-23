'use strict';
// How floor 2's board line comes in (js/electronicsmove.js): each machine's way on skates from the lift to its place, at its
// real size and turned as it goes, clear of everything that stands there by then; what may go on the forks; and that every
// save from before has the whole line.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('The board line comes in', () => {
  const { run } = loadReal();
  run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
  const J = c => JSON.parse(run(`JSON.stringify(${c})`));

  it('each way starts on the platform, ends in its place, and has 3 cm to spare all round', () => {
    const boxes = J(`Object.fromEntries(workshopMachinesOn(2).map(d => { const t = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = t ? d.size.d : d.size.w, h = t ? d.size.w : d.size.d; return [d.key, [d.at.x - w / 2, d.at.x + w / 2, d.at.z - h / 2, d.at.z + h / 2]]; }))`);
    const { order, K, L, gap, IN } = J(`({ order: LINE_ORDER, K: LIFT_SHELF, L: WS_LIFT, gap: WS_LIFT_GAP[2], IN: WS_IN })`);
    const lx = L.x - L.w / 2, rail = K.zPost - 0.07;
    const fixed = [[-9, -3.9, -9, 9], [-9, 9, -9, -IN.z], [-9, 9, IN.z, 9], [IN.x, 9, -9, 9], [lx - 0.2, lx, rail, gap[0]], [lx - 0.2, lx, gap[1], IN.z], [lx - 0.2, IN.x, rail, L.z - L.d / 2],
      ...[-6, -2, 2, 6].map(z => [lx - 0.31, lx - 0.09, z - 0.11, z + 0.11]), [-4.06, -3.84, -6.11, -5.89], [lx - 0.32, lx, 6.14, 6.46]];
    const always = Object.keys(boxes).filter(k => !order.includes(k));
    assert.ok(always.length >= 7, 'the benches are there');
    order.forEach((key, n) => {
      const s = J(`smtSize('${key}')`), way = J(`lineWay('${key}')`);
      const O = [...fixed, ...[...always, ...order.slice(0, n)].map(k => boxes[k])];
      const hit = (x, z, a, m) => {
        const hw = s.w / 2 + m, hd = s.d / 2 + m;
        const c = Math.cos(a), q = Math.sin(a), ex = Math.abs(c) * hw + Math.abs(q) * hd, ez = Math.abs(q) * hw + Math.abs(c) * hd;
        return O.find(b => {
          if (x + ex <= b[0] || x - ex >= b[1] || z + ez <= b[2] || z - ez >= b[3]) return false;
          const cx = (b[0] + b[1]) / 2 - x, cz = (b[2] + b[3]) / 2 - z, bw = (b[1] - b[0]) / 2, bd = (b[3] - b[2]) / 2;
          return Math.abs(cx * c - cz * q) < hw + Math.abs(c) * bw + Math.abs(q) * bd && Math.abs(cx * q + cz * c) < hd + Math.abs(q) * bw + Math.abs(c) * bd;
        });
      };
      const at = way[way.length - 1], b = boxes[key];
      assert.ok(Math.abs(way[0].x - L.x) < 0.05 && way[0].z - s.d / 2 > L.z - L.d / 2 && way[0].z + s.d / 2 < L.z + L.d / 2, `${key} starts on the platform`);
      assert.ok(Math.abs(at.x - (b[0] + b[1]) / 2) < 1e-6 && Math.abs(at.z - (b[2] + b[3]) / 2) < 1e-6, `${key} ends in its place`);
      // (the last leg is the few cm straight in, against its neighbours: touching none)
      const last = Math.hypot(at.x - way[way.length - 2].x, at.z - way[way.length - 2].z);
      assert.ok(last < 0.2 * 1.6, `${key}: the last push is ${(last / 1.6 * 100).toFixed(0)} cm`);
      for (let i = 1; i < way.length; i++) for (let k = 0; k <= 200; k++) {
        const p = way[i - 1], q = way[i], t = k / 200, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, h = hit(x, z, p.ry + (q.ry - p.ry) * t, i === way.length - 1 ? 0 : 0.03 * 1.6);
        assert.ok(!h, `${key}, leg ${i} at ${x.toFixed(2)} ${z.toFixed(2)}: ${h}`);
      }
    });
  });

  it('the tug with him behind it, or he alone, has room beside the machine all the way', () => {
    const boxes = J(`Object.fromEntries(workshopMachinesOn(2).map(d => { const t = Math.abs(Math.sin(d.at.ry || 0)) > 0.7, w = t ? d.size.d : d.size.w, h = t ? d.size.w : d.size.d; return [d.key, [d.at.x - w / 2, d.at.x + w / 2, d.at.z - h / 2, d.at.z + h / 2]]; }))`);
    const { order, K, L, gap, IN } = J(`({ order: LINE_ORDER, K: LIFT_SHELF, L: WS_LIFT, gap: WS_LIFT_GAP[2], IN: WS_IN })`);
    const lx = L.x - L.w / 2, rail = K.zPost - 0.07;
    const fixed = [[-9, -3.9, -9, 9], [-9, 9, -9, -IN.z], [-9, 9, IN.z, 9], [IN.x, 9, -9, 9], [lx - 0.2, lx, rail, gap[0]], [lx - 0.2, lx, gap[1], IN.z], [lx - 0.2, IN.x, rail, L.z - L.d / 2],
      ...[-6, -2, 2, 6].map(z => [lx - 0.31, lx - 0.09, z - 0.11, z + 0.11]), [-4.06, -3.84, -6.11, -5.89], [lx - 0.32, lx, 6.14, 6.46]];
    const always = Object.keys(boxes).filter(k => !order.includes(k));
    assert.ok(always.length >= 7, 'the benches are there');
    order.forEach((key, n) => {
      const O = [...fixed, ...[...always, ...order.slice(0, n)].map(k => boxes[k])], push = J(`LINE_PUSH['${key}']`), legs = J(`lineWay('${key}')`).length - 1;
      assert.equal(push[push.length - 1][3], legs, `${key}: pushed to its place`);
      let from = 0;
      for (const q of push) {
        assert.ok(q[3] > from, `${key}: one after the other`);
        const pts = J(`Array.from({ length: 121 }, (_, i) => { const at = lineAt('${key}', ${from} + (${q[3]} - ${from}) * i / 120), R = LINE_ROOM['${q[0]}'], c = linePushSpot('${key}', at, ${JSON.stringify(q)}, R.l / 2 + 0.01); return [c.x, c.z, c.ry, R.w / 2, R.l / 2]; })`);
        for (const [x, z, a, hw, hd] of pts) {
          const c = Math.cos(a), s = Math.sin(a), ex = Math.abs(c) * hw + Math.abs(s) * hd, ez = Math.abs(s) * hw + Math.abs(c) * hd;
          const bad = O.find(b => { const cx = (b[0] + b[1]) / 2 - x, cz = (b[2] + b[3]) / 2 - z, bw = (b[1] - b[0]) / 2, bd = (b[3] - b[2]) / 2;
            return Math.abs(cx) < ex + bw && Math.abs(cz) < ez + bd && Math.abs(cx * c - cz * s) < hw + Math.abs(c) * bw + Math.abs(s) * bd && Math.abs(cx * s + cz * c) < hd + Math.abs(s) * bw + Math.abs(c) * bd; });
          assert.ok(!bad, `${key}, ${q[0]} at its ${q[1]}, ${x.toFixed(2)} ${z.toFixed(2)}: ${bad}`);
        }
        from = q[3];
      }
    });
  });

  it('on the forks only within the truck\'s own rating; the Juki is over it both ways round and within the lift\'s', () => {
    const r = J(`LINE_ORDER.map(k => ({ k, ...LINE_MACHINES[k], d: SMT_SIZE[k].d, w: SMT_SIZE[k].w, may: flRatedKgAt(LINE_MACHINES[k].fork / 2), other: flRatedKgAt(SMT_SIZE[k].d / 2) }))`);
    r.forEach(m => { assert.ok(m.fork === m.d || m.fork === m.w, m.k); assert.equal(m.kg > m.may, Boolean(m.rolls), `${m.k}: ${m.kg} kg, may ${m.may}`); });
    const juki = r.find(m => m.rolls);
    assert.ok(juki.k === 'pnp' && juki.kg > juki.other && juki.kg < run('LINE_LIFT_KG'));
  });

  it('a save from before has the whole line; a record goes one way only and names the next in the order', () => {
    run(`state.workshop = { known: {}, made: [], jobs: 0 };`);
    assert.deepEqual(J(`[lineNext(), lineMissingFor('pcbline'), lineAdvance('reflow', 'asked'), Boolean(state.workshop.line)]`), [null, [], false, false], 'nothing asked');
    run('lineNewGame();');
    assert.deepEqual(J(`[lineNext(), lineMissingFor('laser'), lineMissingFor('pcbline').length]`), ['reflow', ['laser'], 6]);
    assert.deepEqual(J(`[lineAdvance('reflow', 'asked'), lineAdvance('reflow', 'asked'), lineAdvance('reflow', 'hangar'), lineAdvance('reflow', 'post'), lineStep('reflow')]`), [true, false, true, false, 'hangar']);
    run(`lineAdvance('reflow', 'placed');`);
    assert.equal(run('lineNext()'), 'pnp');
    run(`state.workshop.line.pnp = { at: 'a step of a later version' };`);
    assert.equal(run('lineNext()'), 'paste');
    run('delete state.workshop.line;');
  });

  it('a new game starts without the line; a save from before keeps all of it', () => {
    const load = raw => J(`(() => { const get = keloStore.getItem; state.workshop = null; keloStore.getItem = k => k === BRAIN_KEY ? ${JSON.stringify(raw)} : null; try { loadPersistentBrainState(); } finally { keloStore.getItem = get; } return [Boolean(state.workshop && state.workshop.line), lineNext()]; })()`);
    assert.deepEqual(load(null), [true, 'reflow'], 'no save: the oven first');
    assert.deepEqual(load(JSON.stringify({ workshop: { known: {}, made: [], jobs: 3 } })), [false, null], 'a save without a record owns it');
    assert.deepEqual(load(JSON.stringify({ workshop: { known: {}, line: { reflow: { at: 'placed' } } } })), [true, 'pnp'], 'a record goes on');
  });

  it('a machine that is not in is not on floor 2 and its jobs wait; without a record nothing is any different', () => {
    run(`state.workshop = { known: {}, made: [], jobs: 0 };`);
    const on = () => J(`LINE_ORDER.filter(k => workshopMachinesOn(2).some(d => d.key === k))`), all = J('LINE_ORDER'), n = J('workshopMachinesOn(2).length');
    assert.deepEqual(on(), all);
    run(`machineKnown = () => true; missingSupplies = () => [];`);
    assert.equal(run(`machineReady('laser', {}, { quiet: true })`), true);
    run('lineNewGame();');
    assert.deepEqual(on(), []);
    assert.equal(J('workshopMachinesOn(2).length'), n - all.length, 'the benches stay');
    assert.equal(run(`machineReady('laser', {}, { quiet: true })`), false);
    assert.equal(run(`machineReady('fdm', {}, { quiet: true })`), true, 'the other machines do not wait');
    run(`lineAdvance('laser', 'placed');`);
    assert.deepEqual(on(), ['laser']);
    assert.equal(run(`machineReady('laser', {}, { quiet: true })`), true);
    assert.equal(run(`machineReady('pcbline', {}, { quiet: true })`), false);
    run('delete state.workshop.line;');
    assert.deepEqual(on(), all);
  });
});
