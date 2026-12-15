const { boot } = require('./boot.cjs');
(async () => {
  const a = await boot({ root: process.argv[2], port: 8996 });
  await a.page.waitForTimeout(20000);
  const saved = await a.page.evaluate(() => { state.wallet.balance += 1234.5; state.diaryEntries.unshift({ time: 'probe', location: 'probe', mood: 'probe', text: 'Old Save Marker' }); savePersistentBrainStateNow(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return { ls: o, wallet: state.wallet.balance, ledger: state.wallet.ledger.length, keys: Object.keys(o).length }; });
  const e1 = a.errors.slice(); await a.close();
  const b = await boot({ root: process.argv[3], port: 8996, localStorageInit: saved.ls });
  await b.page.waitForTimeout(20000);
  const r = await b.page.evaluate(() => ({ wallet: state.wallet.balance, ledger: state.wallet.ledger.length, marker: state.diaryEntries.some(d => d.text === 'Old Save Marker') }));
  console.log(JSON.stringify({ made: { wallet: saved.wallet, ledger: saved.ledger, keys: saved.keys, errors: e1.length }, loaded: r, errors: b.errors })); await b.close();
})();
