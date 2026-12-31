// What counts for scripts/planner-knows.cjs: squares that touch hang together, and a piece counts from LONG units on (he learns of what is drawn within 18 units of him: js/solid.js SOLID_YARD.NEAR)
const LONG = 18, SHORT = 3;   // (SHORT: in LA, on a fixed line of the walking network)
function join(cells, least) {
  const left = new Map(cells.map(c => [c[0] + ',' + c[1], c])), out = [];
  for (const [k0, c0] of left) { left.delete(k0); const squares = [c0], q = [c0]; while (q.length) { const [x, z] = q.pop(); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const k = (x + a) + ',' + (z + b), c = left.get(k); if (c) { left.delete(k); squares.push(c); q.push(c); } } }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of squares) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const long = Math.hypot(x1 - x0, z1 - z0); if (long >= least) out.push({ long, box: [x0, x1, z0, z1], squares }); }
  return out.sort((a, b) => b.long - a.long);
}
const ALLOWED = [   // [what it is made of, why his planner may do without it]
  [/^(farm2(Canopy|Trunks|Orchard)( < farm2\w*)*( < farm)?( \| )?)+$/, 'the orchard\'s rows, 40 u: from alley to alley he goes round their end, played 2026-12-31: two and three rows on in 9 and 10 s, as on live'],
  [/^-284,-1\.1,-298,-1\.4 la-world$/, 'the ramp on to the pier itself, seen from its foot: he goes up and down it all day in LA']
];
module.exports = { LONG, SHORT, join, ALLOWED };
