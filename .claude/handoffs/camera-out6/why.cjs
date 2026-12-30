// node why.cjs <rig dir> <name part> [cut|pump] [every]: the looks in which not all of it was in the picture (3 s after setting off left out), or how far off the lens was around each pump; with --say 1 of drive.cjs also why
const fs = require('fs'), { sum } = require('./drive.cjs'), [dir, name, what = 'cut', every = 3] = process.argv.slice(2);
for (const r of JSON.parse(fs.readFileSync(dir + '/rig.json'))) { if (!r.log || !r.name.toLowerCase().includes(name.toLowerCase())) continue; const L = r.log; sum(L); console.log(r.name, L.length);
  const line = q => `${q.t.toFixed(1)} ${q.all ? 'ok ' : 'CUT'} worst ${q.worst} off ${q.off} d ${q.d} v ${q.v} open ${q.open}${q.fresh ? ' fresh' : ''} size ${q.size} at ${q.at.map(v => v.toFixed(0))} | ${q.V || ''}`;
  if (what === 'cut') L.filter(q => !q.all && !q.fresh && q.v > 0.3).filter((q, i) => i % every === 0).slice(0, 60).forEach(q => console.log(line(q)));
  else L.forEach((q, i) => { if (i % every === 0) console.log(line(q)); }); }
