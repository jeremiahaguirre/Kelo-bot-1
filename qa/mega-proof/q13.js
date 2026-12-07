// One big-project stage in the game, the whole way: the Life panel's plan (megaPlanNextStage), his
// reading and letters, the human delivering exactly what he asked for at the Post Office (as the Deliver
// button does: postMail + fulfilled), his collecting it, and the stage built on site at the landmark.
module.exports = async ({ page, shot, look }) => {
  const ID = process.env.MEGA || 'lighthouse';
  await page.evaluate(() => { state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: true, plant: true }); });
  await page.waitForTimeout(45000);
  const r0 = await page.evaluate((ID) => {
    { const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = 10.0; }
    const b = MEGA_BUILDS.find(x => x.id === ID);
    const site = (window.keloLandmarkSites() || []).find(s => s.id === ID);
    return { planned: megaPlanNextStage(ID), work: megaWorkSpot(b), site: site && { x: site.x, z: site.z, ws: site.workSpot } };
  }, ID);
  console.log('start', JSON.stringify(r0));
  let last = '', delivered = false;
  for (let i = 0; i < 1200; i++) {
    await page.waitForTimeout(2000);
    const s = await page.evaluate((ID) => {
      const p = state.projects.find(q => q.key && q.key.startsWith('mega_' + ID));
      const lt = keloLongTermApi.loadLongTerm(localStorage);
      const open = state.requestsToUser.filter(r => !r.fulfilled && r.isToolRequest).map(r => r.requestedGear);
      return { p: p ? p.key + ':' + p.status : null, prog: lt.megaProgress[ID] || 0, open, mail: (state.mailbox || []).length,
        mood: state.moodTitle, say: String(state.speechBubble || '').slice(0, 80), bot: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)] };
    }, ID);
    const key = JSON.stringify([s.p, s.prog, s.open, s.mail, s.mood]);
    if (key !== last) console.log(i * 2, JSON.stringify(s));
    last = key;
    // the human sends exactly what he asked for, once his letters are out
    if (!delivered && s.p && /gathering/.test(s.p) && s.open.length) {
      await page.waitForTimeout(3000);
      const sent = await page.evaluate(() => state.requestsToUser.filter(r => !r.fulfilled && r.isToolRequest).map(r => {
        const e = postMail({ kind: 'request', from: 'tester', name: r.requestedGear, category: r.category, emoji: r.icon, note: '' });
        if (e) { r.fulfilled = true; r.userAnswer = r.requestedGear; }
        return r.requestedGear;
      }));
      console.log('delivered', JSON.stringify(sent));
      delivered = true;
    }
    if (s.prog >= 1 || (s.p && /built|abandoned/.test(s.p))) {
      const end = await page.evaluate((ID) => { const w = megaWorkSpot(MEGA_BUILDS.find(x => x.id === ID)); return { bot: state.botPos, w, d: Math.hypot(state.botPos.x - w.x, state.botPos.z - w.z), owned: ownedItemNames().filter(n => /concrete|blocks/i.test(n)), diary: state.diaryEntries[0] && state.diaryEntries[0].text }; }, ID);
      console.log('end', JSON.stringify(end));
      const c = await page.evaluate((ID) => { const s = window.keloLandmarkSites().find(x => x.id === ID); return { x: s.x, z: s.z }; }, ID);
      await look(c.x + 22, 14, c.z - 22, c.x, 6, c.z);
      await page.waitForTimeout(1500);
      await shot('mega-' + ID + '-stage1');
      // a home-world building from the same camera distance, to compare surfaces and light
      await look(34.6 + 22, 14, -15 - 22, 34.6, 4, -15);
      await page.waitForTimeout(1500);
      await shot('home-workshop-compare');
      break;
    }
  }
};
