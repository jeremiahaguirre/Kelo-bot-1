module.exports = async (page) => {
  await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._S = [];
    LA_ACTIVITIES.push({ key: 'test:x', weight: () => 0, run: async W => { window._S.push('ran'); await laWait(3000); window._S.push('waited'); } });
    window._laWantActivity = 'test:x'; laTripTeleport();
  });
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(8000);
    console.log(JSON.stringify(await page.evaluate(() => { const p = laHere(); return { t: state.moodTitle, S: window._S, p: [p.x.toFixed(1), p.y.toFixed(2), p.z.toFixed(1)], names: Object.values(laWorld.places).filter(q => /start/.test(q.name)).map(q => q.id + '=' + q.name), want: window._laWantActivity }; })));
  }
};
