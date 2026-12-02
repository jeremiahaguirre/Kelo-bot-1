const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8924, gfx: 'fast' }); const { page } = G;
  const s = () => page.evaluate(() => ({ t: state.moodTitle, sp: (state.speechBubble || '').slice(0, 40), place: state.customPlaceName, dom: document.getElementById('bubbleMoodTitle').textContent, domSp: document.getElementById('bubbleSpeech').textContent.slice(0, 40), phase: laTripPhase() }));
  console.log('loaded', JSON.stringify(await s()));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  for (let i = 0; i < 5; i++) { await page.waitForTimeout(3000); console.log('after', i * 3, JSON.stringify(await s())); }
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
