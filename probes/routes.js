module.exports = async (page, shot) => {
  const r = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    await new Promise(r => setTimeout(r, 2000));
    const W = laWorld, ids = Object.keys(W.places), out = [];
    for (const a of ids) for (const b of ids) {
      if (a === b) continue;
      const P = laKuberStreetSpot(W, W.places[a].door), E = laKuberStreetSpot(W, W.places[b].door);
      if (!P || !E) continue;
      const poly = laKuberRoute(W, P, E);
      if (!poly) { out.push([a, b, 'none']); continue; }
      const turns = [];
      for (let i = 1; i < poly.length - 1; i++) { const d1x = poly[i].x - poly[i-1].x, d1z = poly[i].z - poly[i-1].z, d2x = poly[i+1].x - poly[i].x, d2z = poly[i+1].z - poly[i].z; const cr = d1x * d2z - d1z * d2x; turns.push(cr > 0 ? 'R' : 'L'); }
      out.push([a, b, turns.join(''), Math.round(Math.hypot(P.x - W.places[a].door.x, P.z - W.places[a].door.z))]);
    }
    return { streets: W.streets, n: W.kuberNet.nodes.length, out };
  });
  console.log(JSON.stringify(r.streets));
  console.log('nodes', r.n);
  r.out.forEach(o => console.log(o.join(' ')));
};
