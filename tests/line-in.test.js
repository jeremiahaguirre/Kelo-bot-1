'use strict';
// How floor 2's small machines come in (js/electronicscrate.js, js/electronicsroll.js): the crate is cut to the machine, the forks go in under
// its frame and out over the pallet truck's forks with room to spare, the truck's ways join up, and the save goes on where it was.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { loadReal } = require('./north-real');
const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`)), KEYS = ['aoi', 'pcbmill', 'laser'];
// A model's boxes by node name (metres): { name: [min, max] } with the nodes over them added up
function boxes(file) {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/workshop', file)), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), out = {};
  const walk = (i, o, up) => { const n = j.nodes[i], t = (n.translation || [0, 0, 0]).map((v, k) => v + o[k]), names = [...up, n.name];
    if (n.mesh !== undefined) j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; names.forEach(m => { const q = out[m] = out[m] || [[9, 9, 9], [-9, -9, -9]]; for (let k = 0; k < 3; k++) { q[0][k] = Math.min(q[0][k], a.min[k] + t[k]); q[1][k] = Math.max(q[1][k], a.max[k] + t[k]); } }); });
    (n.children || []).forEach(c => walk(c, t, names)); };
  j.scenes[0].nodes.forEach(i => walk(i, [0, 0, 0], []));
  return out;
}
const crate = boxes('machine-crate.glb'), file = { aoi: 'smt-aoi.glb', pcbmill: 'smt-mill.glb', laser: 'smt-laser.glb' };

describe('Floor 2\'s machines on their way in', () => {
  for (const key of KEYS) {
    it(`${key}: its crate goes round it as it travels, without what stays in the room`, () => {
      const all = boxes(file[key]); assert.ok(all.hookup, 'the mains lead and floor box are a node of their own');
      const lo = [9, 9, 9], hi = [-9, -9, -9];
      for (const [n, b] of Object.entries(all)) if (/_/.test(n) && !/^hookup|^mark/.test(n)) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b[0][k]); hi[k] = Math.max(hi[k], b[1][k]); }
      const C = crate['crate_' + key], floor = 0.144;
      assert.ok(C[0][0] < lo[0] - 0.05 && C[1][0] > hi[0] + 0.05 && C[0][2] < lo[2] - 0.05 && C[1][2] > hi[2] + 0.05, 'room at the sides');
      assert.ok(crate['lid_' + key][0][1] > floor + hi[1] + 0.01 && crate['lid_' + key][0][1] < floor + hi[1] + 0.1, 'room under the lid, no more than a hand');
    });
    it(`${key}: on the platform the tines come out between its frame and the pallet truck's forks`, () => {
      const g = J('({ under: LINE_UNDER / 1.6, gap: LINE_TINE_GAP / 1.6, thick: (FL_TINE.top - FL_TINE.bottom) * FORKLIFT_SCALE / 1.6, lift: 0.120 })');
      const forks = boxes('machine-mover.glb');
      assert.ok(forks.pt_lift, 'the truck has its forks');
      assert.ok(g.under - g.gap - g.thick > 0.085 + 0.01 && g.gap > 0.01, `${((g.under - g.gap - g.thick - 0.085) * 1000).toFixed(0)} mm over the forks, ${(g.gap * 1000).toFixed(0)} under the frame`);
    });
    it(`${key}: the forklift stands clear of the pallet truck, and inside door 1`, () => {
      const q = J(`(() => { const w = lineRollWay('${key}')[0], a = lineRollAt('${key}', w), L = lineForkLoad('${key}'); return { m: a.machine, z: w.z, front: a.machine.z + L.load - FL_SIZE.bodyFront, half: FL_SIZE.halfW, D: WS_DOORS.vehicle, L: WS_LIFT }; })()`);
      assert.ok(q.front > q.z + 0.27 * 1.6 + 0.08, `${((q.front - q.z) / 1.6 - 0.27).toFixed(2)} m from its fork face to the truck`);
      assert.ok(q.m.x - q.half > q.L.x - q.L.w / 2 + 0.2 && q.m.x + q.half < q.D.x + q.D.w / 2 - 0.2, 'between the elevator\'s rail and the door\'s jamb');
    });
    it(`${key}: the truck's ways only roll along its forks or turn, and join up`, () => {
      const w = J(`({ down: lineTruckWay('${key}'), up: lineRollWay('${key}'), home: lineHomeWay('${key}'), back: lineBackWay() })`);
      for (const [n, way] of Object.entries(w)) for (let i = 1; i < way.length; i++) {
        const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1e-6) continue;
        assert.ok(Math.abs(b.h - a.h) < 1e-6 && Math.abs(dx * Math.cos(a.h) - dz * Math.sin(a.h)) < 0.012 * d, `${n}, leg ${i} runs along the forks`);
      }
      const same = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1e-6 && Math.abs(Math.sin((a.h - b.h) / 2)) < 1e-6;
      assert.ok(same(w.down[w.down.length - 1], w.up[0]), 'down ends where up begins');
      assert.ok(same(w.up[w.up.length - 1], w.home[0]) && same(w.home[w.home.length - 1], w.back[0]) && same(w.back[w.back.length - 1], w.down[0]), 'home begins at the machine, goes on on floor 1 and ends in its corner');
      const on = q => J(`(() => { const p = ${JSON.stringify(q)}, h = lineRollAt('${key}', p).he, L = WS_LIFT; return [h, { x: p.x + 0.26 * Math.sin(p.h), z: p.z + 0.26 * Math.cos(p.h) }].every(k => Math.abs(k.x - L.x) < L.w / 2 - 0.3 && Math.abs(k.z - L.z) < L.d / 2 - 0.3); })()`);
      assert.ok(on(w.up[0]) && on(w.back[0]), 'he and the truck stand on the platform for the ride, up and down');
    });
  }
  const game = `state.vehicles = [{ id: 'f', name: 'an electric forklift', kind: 'forklift', x: 0, z: 0 }]; state.requestsToUser = []; state.mailbox = []; state.belongings = []; state.diaryEntries = []; state.poCrate = null; state.wallet = walletDefault(); state.wallet.migrated = 1; showToast = () => {}; coolDownActivity = () => {}; lineNewGame();`;
  const send = key => J(`(() => { const r = lineRequest('${key}'); return Boolean(postMail({ kind: 'request', from: 'Ann', name: r.requestedGear, category: r.category, emoji: r.icon, note: '' })); })()`);
  it('an empty wallet gets all six, one after the other in the order, each asked for and sent; the wallet is the same before and after', () => {
    run(game); const w = J('state.wallet'), order = J('LINE_ORDER'); assert.equal(w.balance, 0);
    for (const key of order) {
      assert.equal(run('lineNext()'), key); assert.equal(run('lineAsk()'), true); assert.equal(run('lineAsk()'), false, 'asked once');
      const open = J('state.requestsToUser.filter(r => !r.fulfilled).map(r => [r.requestedGear, r.isToolRequest, r.line])'); assert.deepEqual(open, [[run(`LINE_MACHINES['${key}'].ask`), true, key]]);
      assert.equal(run(`lineStep('${key}')`), 'want', 'nothing comes before it is sent'); assert.equal(send(key), true);
      assert.equal(run(`lineStep('${key}')`), 'asked'); assert.match(run('state.speechBubble'), /^Ann is sending me an? .* for floor 2\./); assert.ok(J(`Math.abs(lineRecord()['${key}'].due - Date.now() - lineHours(4)) < 5000`), 'the post time as before');
      run(`lineTick()`); assert.equal(run('state.mailbox.length'), 0, 'no papers before their time'); run(`lineRecord()['${key}'].due = 0; lineTick()`);
      const m = J('state.mailbox'); assert.equal(m.length, 1); assert.deepEqual([m[0].kind, m[0].from], ['linecrate', 'Ann']);
      run(`state.mailbox = []; lineRecord()['${key}'] = { at: 'placed' };`);
    }
    assert.equal(run('lineNext()'), null); assert.equal(run('lineAsk()'), false); assert.deepEqual(J('state.wallet'), w); assert.equal(run('state.belongings.length'), 0, 'none of them is a thing in his Storehouse');
    const said = J('[state.speechBubble, ...state.diaryEntries.map(d => d.mood + d.text), ...state.requestsToUser.map(r => r.question + r.title)]').join(' '); assert.doesNotMatch(said, /\$|bought|paid|price|dealer|earn|save up/i);
  });
  it('sent as a gift of that name it comes the same way; after a no he asks again a day later', () => {
    run(game + 'lineAsk()'); assert.equal(J(`Boolean(postMail({ kind: 'gift', from: '', name: 'a heller reflow oven' }).id)`), true); assert.equal(run("lineStep('reflow')"), 'asked'); assert.equal(run('state.mailbox.length'), 0); assert.match(run('state.speechBubble'), /^My human is sending me/); assert.equal(run('Boolean(lineRequest(\'reflow\'))'), false);
    run(game + 'lineAsk(); Object.assign(state.requestsToUser[0], { fulfilled: true, declined: true })'); assert.equal(run('lineAsk()'), false); assert.equal(run('lineAsk()'), false);
    run('lineRecord().reflow.again = 0'); assert.equal(run('lineAsk()'), true); assert.equal(run('lineStep(\'reflow\')'), 'want');
    run(game); assert.equal(J(`(() => { const e = postMail({ kind: 'gift', from: 'Ann', name: 'A teddy bear' }); return e.id; })()`).slice(0, 5), 'mail-', 'other mail is mail as always');
  });
  it('one paid for on the build that sold them goes on, and the money comes back once, a line each in the ledger', () => {
    run(game + `const due0 = Date.now() + 1e6; Object.assign(lineRecord(), { reflow: { at: 'placed', price: 19500 }, pnp: { at: 'asked', since: 1, due: due0, price: 26000 } }); state.wallet.balance = 5; isSleeping = false; state.isSleeping = true;`);
    run('lineTick()'); assert.equal(run('walletBalance()'), 45505); assert.deepEqual(J('state.wallet.ledger.map(e => e.amount)'), [26000, 19500]); assert.match(J('state.wallet.ledger[0].note'), /Money back/);
    assert.deepEqual(J(`[lineStep('reflow'), lineStep('pnp'), lineRecord().pnp.due === due0]`), ['placed', 'asked', true]);
    run('lineTick(); state.workshop.line = JSON.parse(JSON.stringify(state.workshop.line)); lineTick()'); assert.equal(run('walletBalance()'), 45505); assert.equal(run('state.wallet.ledger.length'), 2);
    run('state.isSleeping = false');
  });
  it('a save without a record of the line: nothing asked, nothing sent back, its gifts are gifts', () => {
    run(game + 'delete state.workshop.line; lineTick()'); assert.equal(run('lineAsk()'), false); assert.equal(run('linePaidBack()'), 0); assert.deepEqual(J('[state.requestsToUser.length, state.wallet.balance, state.wallet.ledger.length, Boolean(state.workshop.line)]'), [0, 0, 0, false]);
    assert.equal(J(`postMail({ kind: 'gift', from: 'Ann', name: 'A Heller reflow oven' }).id`).slice(0, 5), 'mail-');
    run(game + `LINE_ORDER.forEach(k => { if (k !== 'pcbmill') lineRecord()[k] = { at: 'placed' }; }); lineRecord().pcbmill = { at: 'asked' }; state.mailbox = []`);
  });
  it('its papers put it on the pad in its crate, and wait while something stands there', () => {
    run("state.poCrate = { what: 'x', at: 1, name: 'x' }"); assert.equal(run("lineCratePut('pcbmill')"), false); assert.equal(run("lineStep('pcbmill')"), 'asked');
    run('state.poCrate = null'); assert.equal(run("lineCratePut('pcbmill')"), true); assert.equal(run('state.poCrate.line'), 'pcbmill'); assert.equal(run('linePending().key'), 'pcbmill');
  });
  it('while it stands on the elevator nobody else rides it', () => {
    run("lineRecord().pcbmill = { at: 'lift' }; lineTruckSet({ at: 'lift', key: 'pcbmill' })");
    assert.equal(run('linePlatformTaken()'), true); assert.ok(J(`[{ at: 'park' }, { at: 'back', key: 'pcbmill', leg: 0 }, { at: 'back', key: 'pcbmill', leg: 3 }].map(t => { const l = lineRecord(), w = l.truck, m = l.pcbmill; l.truck = t; l.pcbmill = { at: 'placed' }; const r = linePlatformTaken(); l.truck = w; l.pcbmill = m; return r; })`).join() === 'false,true,false', 'taken only while the truck stands on it'); assert.equal(run('wsChooseFloorRoute({ x: 3, z: 4 }, 1, 2)'), 'stairs'); assert.equal(run('liftPalletNext()'), null);
    assert.ok(J('wsObstacles(1).some(c => /pallet truck/.test(c.what || \'\'))'));
  });
  it('a game without a record of the line has nothing of this', () => {
    run('delete state.workshop.line; state.poCrate = null');
    assert.equal(run('linePending()'), null); assert.equal(run('lineAsk()'), false); assert.equal(run('linePlatformTaken()'), false);
    assert.ok(!J('wsObstacles(2)').some(c => /pallet truck/.test(c.what || '')));
  });
});
