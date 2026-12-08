// The home house's inside, roof cut away, at the same clock and graphics level as the tower shots
module.exports = async ({ page, shot }) => {
  const HOUR = +(process.env.HOUR || 11), TAG = process.env.TAG || 'home';
  await page.waitForTimeout(40000);
  await page.evaluate((HOUR) => { const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = HOUR; state.roofCutaway = true; }, HOUR);
  await page.waitForTimeout(5000);
  const shotAt = async (name, p, t) => {
    await page.evaluate(([p, t]) => {
      state.cameraMode = 'none';
      camera.position.set(p[0], p[1], p[2]);
      if (typeof controls !== 'undefined' && controls) { controls.target.set(t[0], t[1], t[2]); controls.update(); }
    }, [p, t]);
    await page.waitForTimeout(2000);
    await shot(`${TAG}-${name}`);
  };
  const H = await page.evaluate(() => ({ x: HOUSE.x, z: HOUSE.z, gl: graphicsLevel }));
  console.log('house', JSON.stringify(H));
  await shotAt('house-in', [H.x + 3.2, 2.4, H.z + 1.6], [H.x - 1.5, 0.9, H.z - 1.2]);
  await shotAt('house-plan', [H.x + 0.5, 11, H.z + 5], [H.x, 0, H.z - 0.5]);
};
