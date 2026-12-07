const { open } = require('./lib.js');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/probe';
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(20000);
  for (const [label, file] of [['North wing', 'north-wing'], ['Floor 1', 'floor1'], ['Hangar & Assembly', 'hangar']]) {
    await page.evaluate(() => { const b = document.querySelector('[data-cam="visit"]'); if (b) b.click(); });
    await page.waitForTimeout(3000);
    const ok = await page.evaluate(l => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.includes(l)); if (!b) return false; b.click(); return true; }, label);
    await page.waitForTimeout(14000);
    await page.screenshot({ path: `${OUT}/${file}.png`, timeout: 120000 });
    console.log(label, ok, JSON.stringify(await page.evaluate(() => camera.position.toArray().map(v => +v.toFixed(1)))));
  }
  console.log('errors', JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})();
