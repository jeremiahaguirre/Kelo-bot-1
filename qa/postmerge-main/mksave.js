// On an older main (KELO_ROOT = af6cce4 checkout): unlock LA, earn money, one teleport trip in and out, save; dump storage
const { open } = require('../lib');
const fs = require('fs');
(async () => {
  const G = await open({ port: 8952 }); const { page, errors } = G;
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); walletEarn(321.5, 'farm', 'old-save test earnings'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(4000);
  await page.evaluate(() => { laTripAbortHome(true); });
  await page.waitForTimeout(3000);
  const before = await page.evaluate(() => { savePersistentBrainStateNow(); return { unlocked: laUnlocked(), la: state.la, wallet: { balance: state.wallet.balance, rows: state.wallet.ledger.length }, phase: laTripPhase() }; });
  const dump = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  fs.writeFileSync(__dirname + '/oldsave-af6cce4.json', JSON.stringify(dump));
  console.log('saved', JSON.stringify(before), 'keys', Object.keys(dump).length, 'errors', errors.length, errors.slice(0, 3));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
