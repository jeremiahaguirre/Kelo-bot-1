// The lot's plan in numbers: buildings, gate, his ways, what stands between them (solid boxes near the ground)
if (!await enter(false)) return 'never in LA'; await wait(300); await near('backlot'); const W = laWorld; const r = v => +v.toFixed(1);
for (const k of ['studioNorth', 'studioSouth']) { const L = laLot(k); N('SUM', k, r(L.x0), r(L.x1), r(L.z0), r(L.z1)); } const G = W.studio.gate; N('SUM gate', r(G.x), r(G.z)); for (const R of W.studio.rooms) N('SUM', R.file, r(R.shop.g.position.x), r(R.shop.g.position.z), 'w', r(R.shop.Wd), 'd', R.shop.D, 'ry', r(R.shop.g.rotation.y)); const b = W.studio.backlot.bl; N('SUM backlot', r(b.x0), r(b.x1), r(b.z0), r(b.z1));
for (const id of ['casting', 'costume', 'backlot', 'studioGate', 'stage2']) { const p = W.places[id]; if (p) N('SUM place', id, JSON.stringify(p.door || p, (k, v) => typeof v === 'number' ? r(v) : v).slice(0, 200)); }
for (const id of ['casting', 'costume', 'backlot']) { if (typeof laWayTo === 'function') N('SUM way', id, JSON.stringify(laWayTo(id))); }
await wait(2500); window.__over = true; return "over";
