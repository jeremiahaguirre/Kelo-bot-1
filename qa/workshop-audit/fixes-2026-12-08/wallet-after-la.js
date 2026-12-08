// Wallet after LA loads: no second init (same functions, no second lawallet script, no page errors) and no
// double credit (the same sales book the same amounts before and after, and the 5 s watcher adds nothing more).
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/walletla';
const log = s => { console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  const { browser, page, errors } = await open({ dsf: 1, w: 800, h: 500 });
  await page.waitForTimeout(15000);
  const sale = tag => page.evaluate(async tag => {
    const W = walletState(), b0 = walletBalance(), rows0 = W.ledger ? W.ledger.length : 0;
    const order = { title: `Wallet check ${tag}`, kind: 'made', payout: 10 };
    const booked = vorderBook(order);
    const b1 = walletBalance();
    state.shop = state.shop || {}; state.shop.earnings = (Number(state.shop.earnings) || 0) + 5;   // a website sale in the shop's book
    walletWatch();
    const b2 = walletBalance();
    const snap = new Set((W.ledger || []).map(r => JSON.stringify(r)));
    await new Promise(r => setTimeout(r, 12000));   // two watcher ticks
    const b3 = walletBalance();
    const rows = (W.ledger || []).filter(r => JSON.stringify(r).includes(`Wallet check ${tag}`)).length;
    const during = (W.ledger || []).filter(r => !snap.has(JSON.stringify(r))); return { during, booked, order: +(b1 - b0).toFixed(2), website: +(b2 - b1).toFixed(2), afterTicks: +(b3 - b2).toFixed(2), rows, ledgerGrew: (W.ledger || []).length - rows0 };
  }, tag);
  const before = await page.evaluate(() => { window.__refs = { walletEarn, walletWatch, walletState, walletAdd, laOnReady }; return { la: typeof renderLaStorePanel === 'function', scripts: [...document.scripts].map(s => s.src).filter(s => /lawallet|kelo-la|lastore/.test(s)) }; });
  log('before LA: ' + JSON.stringify(before));
  log('sale before LA: ' + JSON.stringify(await sale('A')));
  const load = await page.evaluate(async () => { const t = Date.now(); await ensureLaLoaded(); return { ms: Date.now() - t, la: typeof renderLaStorePanel === 'function', scripts: [...document.scripts].map(s => s.src.replace(/^.*\//, '')).filter(s => /lawallet|kelo-la|^la/.test(s)) }; });
  log('LA loaded: ' + JSON.stringify(load));
  await page.waitForTimeout(3000);
  const same = await page.evaluate(() => Object.fromEntries(Object.entries(window.__refs).map(([k, f]) => [k, window[k] === f || eval(k) === f])));
  log('same functions after LA: ' + JSON.stringify(same));
  log('sale after LA: ' + JSON.stringify(await sale('B')));
  log('page errors: ' + errors.length + ' ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
