// Casa Luz visit, sampled every 100 ms: his distance to the door line (shop frame z) and how open the door is
const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8941 }); const { page, errors } = G;
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.3; walletEarn(5000, 'test', 'test money'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(4000);
  const r = await page.evaluate(() => new Promise(async res => {
    const s = laWorld.shops.casaLuz, samples = [];
    const iv = setInterval(() => { const p = laShopToLocalInv(s, laHere()); samples.push({ x: +(p.x / LA_U).toFixed(2), z: +(p.z / LA_U).toFixed(2), open: +s.doorCtrl.getOpen().toFixed(2) }); }, 100);
    await laGoTo('casaLuz'); await laShopVisit('casaLuz');
    clearInterval(iv);
    // the crossings of the door line (z = -0.18 m in the shop frame, within the 1.88 m opening)
    const near = samples.filter(q => Math.abs(q.z + 0.18) < 0.6 && Math.abs(q.x) < 1.2);
    res({ n: samples.length, crossings: near, minOpenWhileCrossing: near.length ? Math.min(...near.map(q => q.open)) : null, finalOpen: s.doorCtrl.getOpen() });
  }));
  console.log(JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 3));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
