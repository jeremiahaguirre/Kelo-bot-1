// node tab.mjs <out of tab.sh> [play]: live against ours; with a second word every play by itself (n, mean, frames over 30 / 50 / 100 ms, seen ones only)
import fs from 'fs'; const O = process.argv[2], each = process.argv[3];
for (const d of fs.readdirSync(O).sort()) { const g = n => { const f = `${O}/${d}/${d.split('-')[2]}-${n}.json`; return fs.existsSync(f) && fs.existsSync(`${O}/${d}/${n}.done`) ? JSON.parse(fs.readFileSync(f)) : null; }, L = g('live'), U = g('ours'); if (!L || !U) continue;
  const row = Y => { const k = Object.values(Y).reduce((a, b) => a.map((v, i) => v + b[i]), [0, 0, 0, 0, 0]); return `${(k[1] / k[0]).toFixed(2)} ms, ${k.slice(2).join(' / ')} of ${k[0]}`; };
  console.log(`${d}: live ${row(L.by)} | ours ${row(U.by)}`);
  if (each) for (const p of new Set([...Object.keys(L.by), ...Object.keys(U.by)])) { const f = Y => Y ? `${String(Y[0]).padStart(6)} ${(Y[1] / Y[0]).toFixed(2).padStart(6)} ${Y.slice(2).join('/').padStart(8)}` : '     - '.padEnd(22); console.log(`   ${p.slice(0, 34).padEnd(34)} ${f(L.by[p])} | ${f(U.by[p])} ${L.by[p] && U.by[p] ? ((U.by[p][1] / U.by[p][0]) / (L.by[p][1] / L.by[p][0]) * 100 - 100).toFixed(0) + ' %' : ''}`); } }
