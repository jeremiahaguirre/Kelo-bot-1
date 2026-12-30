// The long stands of a day, by kind: node stands.mjs <out dir> [least seconds = 40]: every spell of standing free under one card (scripts/play-check.cjs --diary), what he had picked, the card, the place; then the sums by card
import fs from 'node:fs';
const L = fs.readFileSync(process.argv[2] + '/log.txt', 'utf8').split('\n'), least = +(process.argv[3] || 40), E = []; for (const l of L) { const m = / DAY (\w+) (\{.*)$/.exec(l); if (m) try { E.push({ k: m[1], ...JSON.parse(m[2]) }); } catch { /* cut */ } }
let last = null, why = '', end = ''; const by = {}, out = [];
for (const e of E) {
  if (e.k === 'ACT') { why = e.key; end = ''; } else if (e.k === 'WANT') why = 'own: ' + e.w; else if (e.k === 'END') end = String(e.r);
  if (e.k !== 'CARD') continue;
  if (last && e.was && e.was.idle >= least) out.push({ s: Math.round(e.was.idle), all: Math.round(e.was.idle + e.was.work + e.was.foot + e.was.ride), h: last.h, at: last.at, place: last.place, c: last.c, why: last.why, next: e.c });
  last = { ...e, why: why + (end ? ' (' + end + ')' : '') };
}
for (const q of out) { console.log(`${q.h} ${q.s} s of ${q.all} at ${q.at} | ${q.c} | ${q.why} | ${q.place || ''} | then ${q.next}`.slice(0, 230)); const b = by[q.c] = by[q.c] || [0, 0]; b[0]++; b[1] += q.s; }
console.log(`${out.length} stands, ${(out.reduce((a, q) => a + q.s, 0) / 60).toFixed(0)} min`); for (const [c, b] of Object.entries(by).sort((a, b) => b[1][1] - a[1][1])) console.log(`  ${b[0]} x ${b[1]} s  ${c}`);
