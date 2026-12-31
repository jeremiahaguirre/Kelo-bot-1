// node work.cjs <rig dir>...: a machine at work, standing or not (drive.cjs's table leaves out what stands): seconds seen, whole %, furthest corner (95 %), how far off it is seen (5 and 95 %), beside behind (median, 95 %),
// how fast the lens itself turns round it (95 %, radians a second, standing), seconds hidden. Without his climbing in and out
const fs = require('fs');
for (const d of process.argv.slice(2)) for (const r of JSON.parse(fs.readFileSync(d + '/rig.json'))) {
  const L = r.log.filter(q => !q.cab), n = L.length || 1, at = (a, p) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(2) : '-'; };
  const T = []; for (let i = 1; i < L.length; i++) if (L[i].v < 0.3 && L[i].t - L[i - 1].t < 0.2) T.push(Math.abs(L[i].off - L[i - 1].off) / Math.max(0.03, L[i].t - L[i - 1].t));
  console.log(`${d.split('/').pop().padEnd(16)} ${r.name.padEnd(16)} ${(n / 10).toFixed(0)} s whole ${(100 * L.filter(q => q.all).length / n).toFixed(1)}% worst ${at(L.map(q => q.worst), 0.95)} d ${at(L.map(q => q.d), 0.05)}-${at(L.map(q => q.d), 0.95)} off ${at(L.map(q => q.off), 0.5)}/${at(L.map(q => q.off), 0.95)} turns ${at(T, 0.95)} hidden ${(L.filter(q => q.block >= 3).length / 10).toFixed(1)} s`);
}
