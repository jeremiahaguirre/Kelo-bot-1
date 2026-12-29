// the cars' street net, its ends, and per place which of the four rides (kerb here/over the road, there/over the road) exist
await enter(false); const W = laWorld, N0 = laKuberNet(W), f = v => v.toFixed(0);
N('NOTE HS', N0.hs.map(s => `z${f(s.z)}:${f(s.a)}..${f(s.b)}`).join(' ')); N('NOTE VS', N0.vs.map(s => `x${f(s.x)}:${f(s.a)}..${f(s.b)}`).join(' ')); N('NOTE CROSS', W.streets.crossings.map(c => f(c.x) + ',' + f(c.z)).join(' ')); N('NOTE ENDS', laKuberEnds(W).map(e => f(e.x) + ',' + f(e.z)).join(' '));
const flip = q => ({ ...q, side: -q.side, dx: -q.dx, dz: -q.dz }), P = laKuberStreetSpot(W, W.places.bank.door);
for (const id in W.places) { const E = laKuberStreetSpot(W, W.places[id].door); const r = (a, b) => [[a, b], [a, flip(b)], [flip(a), b], [flip(a), flip(b)]].map(([p, e]) => (laKuberRoute(W, p, e) ? 'r' : '-') + (laKuberFar(W, p, true) ? 'i' : '-') + (laKuberFar(W, e, false) ? 'o' : '-')).join(' '); N('NOTE', id, `spot ${f(E.x)},${f(E.z)} dir ${E.dx},${E.dz} door ${f(W.places[id].door.x)},${f(W.places[id].door.z)}`, 'TO', r(P, E), 'BACK', r(E, P)); await wait(30); }
window.__over = true; return 1;
