const { open } = require('./lib');
(async () => {
  const G = await open({});
  const { page, shot, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); state.isBusy = true; const s = laHomeStation(); state.botPos = { x: s.entrance.x - 3, z: s.entrance.z + 3 }; state.targetPos = { ...state.botPos }; });
  await page.waitForTimeout(2000);
  console.log(await page.evaluate(() => JSON.stringify({ b: state.botPos, g: getIslandGroundHeight(state.botPos.x, state.botPos.z), off: typeof offLimits === 'function' ? offLimits(112, -105) : null })));
  await page.evaluate(() => { const s = laHomeStation(); state.targetPos = { x: s.entrance.x, z: s.entrance.z }; });
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(2000); console.log(await page.evaluate(() => JSON.stringify({ b: state.botPos, t: state.targetPos, busy: state.isBusy, mood: state.moodTitle }))); }
  await G.close();
})();
