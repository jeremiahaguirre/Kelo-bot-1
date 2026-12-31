// The long stands of a day, one by one: node stands.mjs <out dir of scripts/play-check.cjs --diary>. play-check writes STOOD when he takes the next step, with the card of THEN: here the cards
// that were up while he stood, the seconds of each, and whether he was free (nothing that holds him: free) or at something (busy). Last: the sums by card
import fs from 'node:fs';
const L = fs.readFileSync(process.argv[2] + '/log.txt', 'utf8').split('\n'), C = [], T = [], by = {};
for (const l of L) { let m = / DAY CARD (\{.*)$/.exec(l); if (m) try { C.push(JSON.parse(m[1])); } catch { /* cut */ } m = /^([\d.]+) STOOD (\d+) s at (\S+)/.exec(l); if (m) T.push([+m[1], +m[2], m[3]]); }
for (const [t, s, at] of T) {
  const on = []; let hour = ''; C.forEach((c, i) => { const n = C[i + 1], a = Math.max(c.t, t - s), b = Math.min(n ? n.t : Infinity, t); if (b - a < 1) return; const w = n && n.was || {}, free = (w.idle || 0) > (w.work || 0); hour = hour || c.h; on.push([Math.round(b - a), free ? 'free' : 'busy', c.c]); });
  on.sort((a, b) => b[0] - a[0]); console.log(`${hour} ${s} s at ${at} | ` + on.slice(0, 3).map(q => `${q[2]} (${q[0]} ${q[1]})`).join(' > '));
  for (const [n, f, c] of on) { const b = by[f + ': ' + c] = by[f + ': ' + c] || [0, 0]; b[0]++; b[1] += n; }
}
console.log(`${T.length} stands, ${(T.reduce((a, q) => a + q[1], 0) / 60).toFixed(0)} min`); for (const [c, b] of Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 30)) console.log(`  ${b[1]} s in ${b[0]}  ${c}`);
