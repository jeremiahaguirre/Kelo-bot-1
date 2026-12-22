const { chromium } = require('playwright'); const { spawn } = require('child_process');
const fs = require('fs'); const LINK = __dirname + '/served';
const point = dir => { try { fs.unlinkSync(LINK); } catch (e) {} fs.symlinkSync(dir, LINK); };
const serve = () => spawn('python3', ['-m', 'http.server', '8975', '--bind', '127.0.0.1', '--directory', LINK], { stdio: 'ignore' });
const open = async (ctx, q = '') => {
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  const c = await ctx.newCDPSession(page); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.goto('http://127.0.0.1:8975/' + q, { timeout: 240000 });
  await page.waitForFunction(() => typeof walletBalance === 'function', null, { timeout: 240000 });
  await page.waitForTimeout(10000); return { page, errors };
};
(async () => {
  const [mainDir, branchDir] = process.argv.slice(2);
  const b = await chromium.launch(); const ctx = await b.newContext({ serviceWorkers: 'block' });
  point(mainDir); const srv = serve(); await new Promise(r => setTimeout(r, 1500));
  const A = await open(ctx);
  await A.page.evaluate(() => { const n = 1234 - walletBalance(); if (n > 0) walletEarn(n, 'test', 'old save marker'); savePersistentBrainState(); });
  await A.page.waitForTimeout(3000);
  console.log('main wallet', await A.page.evaluate(() => walletBalance()), 'pageErrors', A.errors.length);
  const cs = await A.page.evaluate(async () => { const k = await caches.keys(); for (const x of k) await caches.delete(x); return k; }); console.log('cleared caches', cs.length);
  await A.page.close(); point(branchDir);
  const B = await open(ctx, '?branch=' + Date.now());
  console.log('branch:', JSON.stringify(await B.page.evaluate(async () => ({ idx: ((await (await fetch('/', { cache: 'no-store' })).text()).match(/kelo\.[0-9a-f]+\.js/) || [])[0], url: location.href,  wallet: walletBalance(), jobSplit: typeof jobSplit, jm: typeof jobMs, src: [...document.scripts].map(s => s.src).filter(s => /kelo\./.test(s)) }))), 'pageErrors', B.errors.length, B.errors.slice(0, 3));
  await b.close(); srv.kill();
})();
