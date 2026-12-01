// 1) main's code makes a save (farm earnings set) -> 2) this branch loads it: no page errors, the wallet
// is credited from the farm, the expansion is off and nothing of LA is built; 3) unlock: still fine
const fs = require('fs'), path = require('path');
process.env.KELO_ROOT = process.argv[2] === 'main' ? '/tmp/claude-0/-home-user-Kelo-bot-1/06ca9d33-646a-5dad-8e57-1614bb0a2557/scratchpad/mainwt' : '/home/user/Kelo-bot-1';
const { open } = require('./lib');
const SAVE = path.join(__dirname, 'oldsave.json');
(async () => {
  if (process.argv[2] === 'main') {
    const G = await open({ port: 8913 });
    await G.page.evaluate(() => { farmState().earnings = 1234.5; state.shop.earnings = 50; savePersistentBrainStateNow(); });
    await G.page.waitForTimeout(1500);
    const ls = await G.page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    fs.writeFileSync(SAVE, JSON.stringify(ls));
    console.log('saved keys', Object.keys(ls).length, 'errors', G.errors.length, G.errors.slice(0, 3));
    await G.close();
    return;
  }
  const ls = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
  const G = await open({ port: 8914, init: `(() => { const d = ${JSON.stringify(ls)}; if (!sessionStorage.getItem('seeded')) { for (const k in d) localStorage.setItem(k, d[k]); sessionStorage.setItem('seeded', '1'); } })()` });
  const { page, errors } = G;
  await page.waitForTimeout(8000);
  const r = await page.evaluate(() => {
    let la = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) la++; });
    return { farmEarnings: state.farm.earnings, wallet: walletBalance(), ledger: state.wallet.ledger.map(e => e.note), migrated: Boolean(state.wallet.migrated), unlocked: laUnlocked(), laObjects: la, phase: laTripPhase(), laState: Boolean(state.la), wearing: Boolean(laDressed.group), cardText: (document.getElementById('laStoreBody') || {}).textContent.slice(0, 80) };
  });
  console.log('old save on this branch', JSON.stringify(r));
  await page.evaluate(() => laSetUnlocked(true, 'test'));
  await page.waitForTimeout(3000);
  console.log('after unlock', JSON.stringify(await page.evaluate(() => ({ unlocked: laUnlocked(), wallet: walletBalance(), card: document.getElementById('laStoreBody').textContent.replace(/\s+/g, ' ').slice(0, 160) }))));
  await page.evaluate(() => laSetUnlocked(false));
  await page.waitForTimeout(1500);
  console.log('locked again', JSON.stringify(await page.evaluate(() => { let la = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) la++; }); return { unlocked: laUnlocked(), la }; })));
  console.log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
