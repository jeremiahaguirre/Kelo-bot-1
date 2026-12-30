// His own ways on the lot, walked: from the street through the gate to casting, costume and the backlot, then into every house by its big door and out again.
// A way that ends more than 1.2 u from its goal is a fault. SUM lines: where he got, how far off
if (!await enter(false)) return 'never in LA'; await wait(300); await near('studioGate'); const W = laWorld; await laStreetRooms(W); await laSolidKnown(W); let bad = 0;
const here = () => ({ x: indoorTrip.pos.x - LA_ORIGIN.x, z: indoorTrip.pos.z - LA_ORIGIN.z }), off = (n, p) => { const h = here(), d = Math.hypot(h.x - p.x, h.z - p.z); if (d > 1.2) bad++; N('SUM', d > 1.2 ? 'NOT THERE' : 'there', n, d.toFixed(2), 'at', h.x.toFixed(1), h.z.toFixed(1)); };
for (const id of WAYS || ['casting', 'costume', 'backlot']) { const ok = await laGoTo(id, W, { walkOnly: true }); const d = W.places[id].door; off(id + ' ' + ok, d); }
for (const R of W.studio.rooms.filter(r => r.door && (!HOUSES9 || HOUSES9.includes(r.file)))) {
  const m = (R.door[0] + R.door[1]) / 2, P = z => { const p = laShopToLocal(R.shop, m, z); return { x: p.x, z: p.z, y: z > 0 ? 0.1 : R.shop.F }; }, q = P(3.2);
  Object.assign(indoorTrip.pos, { x: q.x + LA_ORIGIN.x, z: q.z + LA_ORIGIN.z, y: 0.1 }); await wait(500); const deep = P(-4.2);
  await laWalkLocal([P(2), deep]); off(R.file + ' in', deep); await laWalkLocal([P(2), P(3.2)]); off(R.file + ' out', q);
}
N('SUM faults', bad); await wait(500); window.__over = true; return 'over';
