// Old save: play on a build of main (OLD_ROOT), give him something to keep (wallet, a belonging), save, copy every
// localStorage key into this branch's build (KELO_ROOT, another port: a different origin) and load it there.
// Prints what main saved and what this branch shows after loading, and page errors on both.
const { open } = require('./lib.cjs');
(async () => {
  const a = await open({ root: process.env.OLD_ROOT, port: 8984, w: 320, h: 180 });
  await a.page.waitForTimeout(20000);
  const before = await a.page.evaluate(() => {
    state.belongings.push({ name: 'A brass door plate for the old-save check', category: 'item' });
    if (typeof state.balance === 'number') state.balance += 777; walletEarn(321.5, 'acting', 'old-save check');
    savePersistentBrainStateNow();
    const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    return { ls, wallet: walletBalance(), bal: state.balance, n: state.belongings.length, plate: state.belongings.some(b => /brass door plate/.test(b.name)), keys: Object.keys(ls).length };
  });
  await a.close();
  const { chromium } = require('playwright');
  const b = await (async () => {
    // (the same open(), with the save put in localStorage before the page's own scripts run)
    const lib = require('./lib.cjs');
    const orig = chromium.launch.bind(chromium);
    chromium.launch = async o => { const br = await orig(o); const nc = br.newContext.bind(br); br.newContext = async c => { const ctx = await nc(c); await ctx.addInitScript(ls => { if (!sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); } }, before.ls); return ctx; }; return br; };
    return lib.open({ root: process.env.KELO_ROOT, port: 8985, w: 320, h: 180 });
  })();
  await b.page.waitForTimeout(20000);
  const after = await b.page.evaluate(() => ({ wallet: walletBalance(), bal: state.balance, n: state.belongings.length, plate: state.belongings.some(x => /brass door plate/.test(x.name)), doors: typeof WS_DOOR_LIST !== 'undefined' ? WS_DOOR_LIST.length : -1 }));
  console.log(JSON.stringify({ main: { wallet: before.wallet, bal: before.bal, belongings: before.n, plate: before.plate, keys: before.keys, errors: a.errors.length }, branch: { ...after, errors: b.errors.length, first: b.errors.slice(0, 3) } }));
  await b.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
