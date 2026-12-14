const { open } = require('./lib.js');
(async () => {
  const { browser, page, errors, consoleErr } = await open({ w: 800, h: 500 });
  await page.waitForTimeout(30000);
  const r = await page.evaluate(async () => {
    const before = { wallet: typeof walletState === 'function' && walletState().v, laState: typeof laState, bundle: [...document.scripts].map(s => s.src.split('/').pop()).filter(n => /^kelo/.test(n)) };
    let la = null; try { await ensureLaLoaded(); la = { laState: typeof laState, gate: laReadyGate.open }; } catch (e) { la = String(e); }
    return { before, la, north: Boolean(typeof wnBuilt !== 'undefined' && wnBuilt) };
  });
  await page.waitForTimeout(8000);
  console.log(JSON.stringify(r), 'pageErrors', errors.length, JSON.stringify(errors.slice(0, 3)), 'consoleErr', consoleErr.length, JSON.stringify(consoleErr.slice(0, 3)));
  await browser.close();
})();
