module.exports = async (page, shot) => {
  const r = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    const W = laWorld, o = {};
    for (const id of ['casaLuz', 'pacificSurf', 'iceCream']) { const E = laKuberStreetSpot(W, W.places[id].door); o[id] = { door: W.places[id].door, E, n1: laKuberNodeAhead(W, E, false) && 1 }; }
    o.hs = W.streets.hs; o.vs = W.streets.vs; o.cr = W.streets.crossings;
    return o;
  });
  console.log(JSON.stringify(r, (k, v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v));
};
