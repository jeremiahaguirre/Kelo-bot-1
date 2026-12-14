module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd && laWorld.places && laWorld.places.pierLemonade); i++) await new Promise(r => setTimeout(r, 500));
    const W = laWorld, cP = laPierPt(W.carousel.c), tP = laPierPt(W.tiltRide.c);
    const segMin = (pts, c) => { let m = Infinity; for (let i = 1; i < pts.length; i++) m = Math.min(m, laSegDist(c.x, c.z, pts[i - 1], pts[i])); return m; };
    const res = {};
    ['pierLemonade', 'pierPretzels', 'pierTackle'].forEach(id => {
      res[id] = {};
      ['station', 'wheel', 'carousel', 'pierObs', 'coaster', 'beach'].forEach(from => {
        const p = laNavPath(W, W.places[from].node, W.places[id].node);
        if (!p) { res[id][from] = 'NOPATH'; return; }
        res[id][from] = [+segMin(p, cP).toFixed(2), +segMin(p, tP).toFixed(2)];
      });
    });
    return { carouselR: 7.2, tiltBaseR: 3.6, res };
  });
  console.log(JSON.stringify(out));
};
