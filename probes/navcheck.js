module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    const W = laWorld, pr = W.pier, E = W.pierEnd, T = LA_PIER_TURN, O = pr.obs;
    const local = q => { const dx = q.x - T.px, dz = q.z - T.pz; return { x: T.px + dx * T.c - dz * T.s, z: T.pz + dx * T.s + dz * T.c }; };
    const rects = [[pr.walk.a.x, pr.walk.a.z, pr.walk.b.x, pr.walk.b.z], [pr.sq.a.x, pr.sq.a.z, pr.sq.b.x, pr.sq.b.z], [E.walk.x0, E.walk.z0, E.walk.x1, E.walk.z1], [E.deck.x0, E.deck.z0, E.deck.x1, E.deck.z1], [O.x0, O.z0, O.x1, O.z1]];
    const inside = q => { const l = local(q); return rects.some(([x0, z0, x1, z1]) => l.x > x0 + 0.3 && l.x < x1 - 0.3 && l.z > z0 + 0.3 && l.z < z1 - 0.3); };
    const bad = [], seen = new Set();
    W.nav.adj.forEach((list, a) => list.forEach(({ n: b }) => {
      const key = [a.id, b.id].sort().join('|'); if (seen.has(key)) return; seen.add(key);
      for (let k = 0.1; k < 1; k += 0.1) { const q = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k }; if (inside(q) && q.y < LA_PIER_Y - 0.4) { bad.push({ a: { id: a.id, x: +a.x.toFixed(1), z: +a.z.toFixed(1), y: +a.y.toFixed(2) }, b: { id: b.id, x: +b.x.toFixed(1), z: +b.z.toFixed(1), y: +b.y.toFixed(2) } }); break; } }
    }));
    return { edges: seen.size, bad };
  });
  console.log(JSON.stringify(out));
};
