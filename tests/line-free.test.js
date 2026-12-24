'use strict';
// Jeremiah, 2026-12-24, of the six circuit board machines Kelo brings in: "they won't cost him anything". The whole way of each, asked for, sent, its papers opened,
// set down and step by step to its place, with an empty wallet and with a full one: no money out, and none of the game's few places that take money is in the line's files.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const DIR = path.join(__dirname, '..', 'js');
for (const usd of [0, 250000]) it(`all six from the request to their place, papers included, with $${usd} in the wallet: not a cent goes out`, async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { state.vehicles = [{ id: 'f', name: 'an electric forklift', kind: 'forklift', x: 0, z: 0 }]; state.requestsToUser = []; state.mailbox = []; state.belongings = []; state.diaryEntries = []; state.poCrate = null;
    state.wallet = walletDefault(); state.wallet.migrated = 1; state.wallet.balance = ${usd}; showToast = renderAllUI = () => {}; coolDownActivity = () => {}; poCrateShow = () => {}; hvyShow = () => {}; lineNewGame();
    const out = [], spent = [], S0 = walletSpend, A0 = walletAdd; walletSpend = (...a) => { spent.push(a); return S0(...a); }; walletAdd = (...a) => { spent.push(a.slice(1)); return A0(...a); };
    state.botPos = { x: 0, y: 0, z: 0 }; state.isSleeping = true;   // (asleep: the looks go on, he does not set off)
    for (const key of LINE_ORDER) { const steps = [lineAsk()], q = lineRequest(key); postMail({ kind: 'request', from: 'Ann', name: q.requestedGear, category: q.category, emoji: q.icon, note: '' }); steps.push(lineStep(key)); lineRecord()[key].due = 0; lineTick();
      const p = state.mailbox.find(m => m.kind === 'linecrate'); await openParcel(p); steps.push(lineStep(key)); state.poCrate = null; for (const s of LINE_STEPS.slice(3)) { lineAdvance(key, s); lineTick(); } steps.push(lineStep(key), state.mailbox.length); out.push(steps); }
    return JSON.stringify({ out, spent, next: lineNext(), w: state.wallet }); })()`));
  assert.equal(r.next, null); assert.equal(r.out.length, 6);
  r.out.forEach((s, i) => assert.deepEqual(s, [true, 'asked', i < 3 ? 'hangar' : 'post', 'placed', 0]));
  assert.deepEqual(r.spent, []); assert.equal(r.w.balance, usd); assert.deepEqual(r.w.ledger, []);
});
it('money goes out only at the big hangar\'s second forklift, his side games and Los Angeles', () => {
  const at = fs.readdirSync(DIR).filter(f => f.endsWith('.js') && /\bwalletSpend\(/.test(fs.readFileSync(path.join(DIR, f), 'utf8')) && !/^la/.test(f)).sort();
  assert.deepEqual(at, ['forklift.js', 'polish.js']);
  for (const f of fs.readdirSync(DIR).filter(f => /^electronics/.test(f))) assert.doesNotMatch(fs.readFileSync(path.join(DIR, f), 'utf8'), /walletSpend|walletAdd|laPay|wallet\.balance/, f);
});
