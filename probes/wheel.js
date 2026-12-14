module.exports = async (page) => {
  await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter();
    window._S = { ev: [], tr: [] };
    LA_ACTIVITIES.push({ key: 'test:w', weight: () => 0, run: async W => {
      const h = laHere(), from = laNavNearest(W, h.x, h.z), path = laNavPath(W, from, W.places.wheel.node);
      window._S.path = path && path.map(n => n.id + '@' + n.x.toFixed(1) + ',' + n.y.toFixed(2) + ',' + n.z.toFixed(1));
      window._S.ev.push('go'); const ok = await laGoTo('wheel', W, { walkOnly: true }); window._S.ev.push('arrived ' + ok);
    } });
    window._laWantActivity = 'test:w'; laTripTeleport();
    setInterval(() => { const p = laHere(); window._S.tr.push([+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1)]); }, 4000);
  });
  for (let i = 0; i < 24; i++) { await page.waitForTimeout(10000); const s = await page.evaluate(() => window._S.ev.join(',')); if (s.includes('arrived')) break; }
  const S = await page.evaluate(() => window._S);
  console.log(JSON.stringify({ ev: S.ev, path: S.path }));
  console.log(JSON.stringify(S.tr.slice(-30)));
};
