const { open } = require('./lib.js');
(async () => { const { browser, page, errors } = await open({ w: 600, h: 400 }); await page.waitForTimeout(18000);
  const t = await page.evaluate(() => valleyTrees.map(t => [t.id, t.x, t.z, Boolean(t.removed)]));
  require('fs').writeFileSync(process.argv[2], JSON.stringify(t)); console.log(process.argv[2], t.length, 'errors', errors.length); await browser.close(); })();
