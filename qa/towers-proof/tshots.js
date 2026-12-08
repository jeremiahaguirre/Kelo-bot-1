// Tower rooms: shots of the penthouse, the Sky Lounge, the lifts and lobbies, day and night, from fixed cameras
// (LA-local coordinates + LA_ORIGIN). TAG names the set; HOUR the clock.
module.exports = async ({ page, shot, look }) => {
  const TAG = process.env.TAG || 'base', HOUR = +(process.env.HOUR || 11);
  await page.waitForTimeout(40000);
  await page.evaluate(async (HOUR) => {
    state.unlockedFeatures = Object.assign(state.unlockedFeatures || {}, { laExpansion: true });
    if (typeof ensureLaLoaded === 'function') await ensureLaLoaded();
    laSceneEnter();
    const c = ensureCalendar(); c.epoch = Date.now(); c.startHour = HOUR;
  }, HOUR);
  await page.waitForTimeout(6000);
  const cams = await page.evaluate(() => {
    const W = laWorld, O = LA_ORIGIN, ph = W.penthouse, R = W.skyLounge, L = ph.lift, S = W.skyLift;
    const g = ph.g.position, r = R.g.position;
    return {
      O, ph: { x: g.x, y: g.y, z: g.z, D: ph.D, half: ph.half }, sky: { x: r.x, y: r.y, z: r.z, D: R.D }, L: { x: L.x, z: L.z, y0: L.y0, y1: L.y1 }, S: { x: S.x, z: S.z, y1: S.y1 },
      b: laLot('towerB'), a: laLot('towerA')
    };
  });
  const O = cams.O;
  const at = async (name, p, t, hideRoof) => {
    await page.evaluate(([hideRoof]) => {
      const W = laWorld;
      (W.roofs || []).forEach(r => { if (r.group === W.penthouse.g || r.group === W.skyLounge.g) r.roof.visible = !hideRoof; });
      W.interiors && W.interiors.forEach(g => { g.visible = true; });
    }, [hideRoof]);
    await page.evaluate(([p, t]) => {
      state.cameraMode = 'follow';
      const pos = new THREE.Vector3(p[0], p[1], p[2]), lk = new THREE.Vector3(t[0], t[1], t[2]);
      laTrip.shot = { pos, look: lk, label: 'tower check' };
      laTrip.camCur = { p: pos.clone(), t: lk.clone() };
    }, [[O.x + p[0], p[1], O.z + p[2]], [O.x + t[0], t[1], O.z + t[2]]]);
    await page.waitForTimeout(2500);
    await shot(`${TAG}-${name}`);
  };
  const P = cams.ph, Sk = cams.sky, b = cams.b, a = cams.a;
  // penthouse from above (roof off), then at eye height from the core front toward the living room
  await at('ph-plan', [P.x + 2, P.y + 34, P.z - P.D / 2 + 14], [P.x, P.y, P.z - P.D / 2], true);
  await at('ph-living', [P.x + 4, P.y + 2.8, P.z - P.D / 2 + 6], [P.x - P.half + 3, P.y + 1.2, P.z - 8], true);
  await at('ph-kitchen', [P.x - 6, P.y + 3.2, P.z - P.D / 2 - 2], [P.x, P.y + 1.2, P.z - P.D + 2], true);
  await at('ph-bed', [P.x + 2, P.y + 3.2, P.z - P.D / 2 + 3], [P.x + P.half - 3, P.y + 1, P.z - P.D / 2], true);
  // the tower from the street (night windows) and the crown
  await at('tB-street', [b.cx + 40, 24, b.z1 + 110], [b.cx, 50, b.cz], false);
  await at('tB-crown', [b.cx + 30, P.y + 20, b.z1 + 30], [b.cx, P.y + 3, b.cz], false);
  // lobby: from the entrance looking in
  await at('tB-lobby', [b.cx + 3, 4.5, b.z1 + 8], [cams.L.x, 2, cams.L.z], false);
  // Sky Lounge from above and inside
  await at('sky-plan', [Sk.x + 2, Sk.y + 26, Sk.z + 10], [Sk.x, Sk.y, Sk.z + Sk.D / 2], true);
  await at('sky-in', [Sk.x - 6, Sk.y + 2.6, Sk.z + 1.5], [Sk.x + 4, Sk.y + 1.2, Sk.z + Sk.D], true);
  await at('tA-crown', [a.cx + 40, Sk.y + 22, a.z1 + 40], [a.cx, Sk.y + 2, a.cz], false);
};
