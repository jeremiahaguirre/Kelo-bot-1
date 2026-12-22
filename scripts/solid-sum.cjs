// The result files of scripts/solid-check.cjs side by side: node scripts/solid-sum.cjs a.json [b.json ...] : by machine, seconds in things,
// metres, seconds per 100 m, and what it touches most. (LIST=n lines each)
const fs = require('fs'), N = +process.env.LIST || 12;
for (const f of process.argv.slice(2)) {
  const out = JSON.parse(fs.readFileSync(f)), who = new Map(), roll = {}; let him = 0, walked = 0;
  for (const r of out) { walked += r.walked || 0; for (const [k, m] of Object.entries(r.rolled || {})) roll[k] = (roll[k] || 0) + m; for (const h of r.hits) { if (/^(seated|lying|boarding|on stairs)/.test(h.how)) continue; if (!h.vehicle) him += h.s; const k = (h.vehicle || 'he').replace(/ with .*/, m => (/its load/.test(m) ? ' + load' : ' + goods')), q = who.get(k) || { s: 0, things: new Map() }; q.s += h.s; const w = h.what.slice(0, 90) + ' ' + h.size.join('x'), t = q.things.get(w) || { s: 0, cm: 0 }; t.s += h.s; if (h.cm > t.cm) Object.assign(t, { cm: h.cm, at: h.at, thing: h.thing, part: r.name, step: h.step, how: h.how }); q.things.set(w, t); who.set(k, q); } }
  const m = Object.values(roll).reduce((a, b) => a + b, 0), s = [...who].filter(([k]) => k !== 'he').reduce((a, [, q]) => a + q.s, 0);
  console.log(`== ${f.split('/').pop()}: machines ${s.toFixed(1)} s in things over ${m} m = ${(s / Math.max(1, m) * 100).toFixed(2)} s per 100 m; he ${him.toFixed(1)} s over ${walked} m = ${(him / Math.max(1, walked) * 100).toFixed(2)}`);
  for (const [k, q] of who) { console.log(` ${k}: ${q.things.size} things ${q.s.toFixed(1)} s`); [...q.things].sort((a, b) => b[1].s - a[1].s).slice(0, N).forEach(([w, t]) => console.log(`   ${t.s.toFixed(1)} s ${t.cm} cm ${w} at ${t.at.map(v => v.toFixed(1))} thing ${t.thing.map(v => v.toFixed(1))} ${t.part} ${t.step} [${t.how.slice(0, 40)}]`)); }
}
