// The landmarks as built (all stages done, set in the long-term plan for the look), day; then a stage half
// worked (lighthouse stage 1 at 50%: a gathering project with half its hours) to see it grow on site
module.exports = async ({ page, shot, look }) => {
  const TAG = process.env.TAG || 'lm';
  await page.waitForTimeout(42000);
  await page.evaluate(() => {
    const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = +(window.__H || 11);
    const api = keloLongTermApi, lt = api.loadLongTerm(localStorage);
    lt.megaCompleted = ['observatory', 'ferry_pier', 'boathouse_restore', 'foothill_bridge']; lt.megaProgress = { observatory: 5, ferry_pier: 5, boathouse_restore: 4, foothill_bridge: 4, lighthouse: 0 };
    api.saveLongTerm(lt, localStorage);
    state.projects.unshift({ id: 'lhtest', key: 'mega_lighthouse_1', status: 'gathering', startedAt: 1, work: { workedMs: 115.5 * MEGA_HOUR_MS, carried: true, sessions: 30, restUntil: 0 } });
  });
  await page.waitForTimeout(3000);
  const pts = await page.evaluate(() => Object.fromEntries(window.keloLandmarkSites().map(s => [s.id, [s.x, s.z]])));
  const S = [['lighthouse-half', pts.lighthouse, 16, 9], ['observatory', pts.observatory, 13, 4], ['ferry', pts.ferry_pier, 14, 1], ['boathouse', pts.boathouse_restore, 12, 3]];
  for (const [name, [x, z], d, ty] of S) {
    await look(x + d, d * 0.6, z + d, x, ty, z);
    await page.waitForTimeout(2000);
    await shot(`${TAG}-${name}`);
  }
  console.log('frac', JSON.stringify(await page.evaluate(() => megaStageWorkFrac('lighthouse'))));
};
