// Load the old save on the current checkout (KELO_ROOT): LA state, wallet, fares, unlock, page errors
const { open } = require('../lib');
const fs = require('fs');
(async () => {
  const dump = JSON.parse(fs.readFileSync(__dirname + '/oldsave-af6cce4.json', 'utf8'));
  const G2 = await open({ port: 8954, init: `(() => { const d = ${JSON.stringify(dump)}; if (!sessionStorage.getItem('__seeded')) { localStorage.clear(); Object.entries(d).forEach(([k, v]) => localStorage.setItem(k, v)); sessionStorage.setItem('__seeded', '1'); } })()` });
  const { page, errors } = G2;
  await page.waitForTimeout(15000);
  const r = await page.evaluate(() => ({
    laLoaded: typeof laState === 'function', unlocked: typeof laUnlocked === 'function' ? laUnlocked() : null, flag: state.unlockedFeatures && state.unlockedFeatures.laExpansion,
    la: state.la, phase: typeof laTripPhase === 'function' ? laTripPhase() : null,
    wallet: state.wallet && { balance: state.wallet.balance, rows: state.wallet.ledger.length, last: state.wallet.ledger.slice(-3) },
    kuber: typeof laTrip !== 'undefined' ? { kuberCar: Boolean(laTrip.kuber), fares: state.la && state.la.fares } : null,
    botPos: [Math.round(state.botPos.x), Math.round(state.botPos.z)]
  }));
  console.log('loaded', JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 5));
  await G2.close();
})().catch(e => { console.error(e); process.exit(1); });
