const { open } = require('./lib');
(async () => {
  const G = await open({ dsf: 2, port: 8915 });
  const { page, shot, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); state.la.roles.unshift({ id: 'starship', title: 'Starlight Run', genre: 'Science fiction', at: 1, fee: 520, takes: 3, clip: { v: 1, role: 'starship', takes: 3, skin: 'classic' } }); });
  console.log('before play', JSON.stringify(await page.evaluate(() => ({ builds: laClip.builds || 0, open: Boolean(laClip.open) }))));
  const m0 = await page.evaluate(() => ({ geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }));
  await page.evaluate(() => laClipOpen(state.la.roles[0]));
  await page.waitForTimeout(9000);
  await shot('clip-playing');
  const mid = await page.evaluate(() => ({ builds: laClip.builds, t: laClip.open && laClip.open.t, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }));
  await page.evaluate(() => laClipClose());
  await page.waitForTimeout(1500);
  const m1 = await page.evaluate(() => ({ open: Boolean(laClip.open), closes: laClip.closes, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }));
  console.log('mem before', JSON.stringify(m0), 'playing', JSON.stringify(mid), 'after close', JSON.stringify(m1));
  console.log('errors', errors.length, errors.slice(0, 4));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
