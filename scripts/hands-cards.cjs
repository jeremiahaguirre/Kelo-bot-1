// Every card in js/ that names work done with a thing (eating, brushing, reading, sweeping...), and what he holds under it (BUG-689).
//   node scripts/hands-cards.cjs                       the cards that are not on the list yet
//   node scripts/hands-cards.cjs --write <out dir>...  fills the list, scripts/hands-cards.json, from scripts/all-jobs.cjs --hands 1 (what was SEEN)
// The list: { "<file>: <card>": "what is in his hands, or by them" }. An entry written by hand stays. 'not seen yet' is an open question, not an answer.
// tests/hands-cards.test.js fails for a card that is not on it: say there what he holds, and look at it first (within 20 cm of his palm).
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), FILE = path.join(__dirname, 'hands-cards.json');
const V = 'Eating|Tasting|Drinking|Sipping|Having|Brushing|Reading|Writing|Painting|Sketching|Drawing|Watering|Sweeping|Mopping|Wiping|Cleaning|Washing|Polishing|Waxing|Digging|Shovelling|Raking|Hoeing|Mowing|Playing|Photographing|Cutting|Sawing|Pruning|Chopping|Splitting|Bucking|Hammering|Screwing|Tightening|Welding|Soldering|Cooking|Stirring|Baking|Pouring|Fishing|Carving|Dusting|Spraying|Planting|Picking|Feeding|Filling|Scooping|Measuring|Grinding|Sharpening|Greasing|Scraping|Sanding|Drilling|Jackhammering|Stargazing|Making|Unwrapping|Unpacking|Mixing|Plugging|Trowelling|Levelling|Oiling|Servicing|Popping|Sticking|Milking|Treating|Weighing|Packing';
const RE = new RegExp('([\'"`])((?:' + V + ')\\b[^\'"`\\n]{2,90})\\1', 'g'), CARD = /moodTitle|title|[Ss]ay\([^)]*$|Mood\($|\[\[?$/;
function cards() {
  const out = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort()) fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n').forEach(l => {
    const code = l.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, ''); let m; RE.lastIndex = 0;
    while ((m = RE.exec(code))) if (CARD.test(code.slice(Math.max(0, m.index - 60), m.index)) && !/[.!?]$/.test(m[2])) { const k = `${f}: ${m[2]}`; if (!out.includes(k)) out.push(k); }
  });
  return out;
}
const list = () => (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {});
module.exports = { cards, list };
if (require.main === module) {
  const L = list(), all = cards(), w = process.argv.indexOf('--write');
  if (w < 0) { const no = all.filter(k => !L[k]); console.log(no.join('\n') || 'every card is on the list'); process.exit(no.length ? 1 : 0); }
  const T = {}; for (const d of process.argv.slice(w + 1)) { const R = JSON.parse(fs.readFileSync(path.join(d, 'results.json'))); for (const j in R) for (const t in (R[j].build && R[j].build.hands) || {}) { const h = R[j].build.hands[t], q = T[t] || (T[t] = { still: 0, empty: 0, n: {} }); q.still += h.still; q.empty += h.empty; for (const k of ['held', 'near']) for (const n in h[k]) q.n[(k === 'near' ? 'by his palm: ' : '') + n] = (q.n[(k === 'near' ? 'by his palm: ' : '') + n] || 0) + h[k][n]; } }
  const O = {}; for (const k of all) {
    if (L[k] && L[k] !== 'not seen yet') { O[k] = L[k]; continue; }
    const re = new RegExp('^' + k.slice(k.indexOf(': ') + 2).split(/\$\{[^}]*\}?/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*'));
    const hit = Object.entries(T).filter(([t, q]) => re.test(t) && q.still >= 1.5); if (!hit.length) { O[k] = 'not seen yet'; continue; }
    const n = {}; let s = 0, e = 0; for (const [, q] of hit) { s += q.still; e += q.empty; for (const x in q.n) n[x] = (n[x] || 0) + q.n[x]; }
    O[k] = (e > 0.5 * s ? 'EMPTY ' : 'seen: ') + (Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]).join(', ') || 'nothing') + ` (${s.toFixed(0)} s, empty ${e.toFixed(0)} s)`;
  }
  fs.writeFileSync(FILE, JSON.stringify(O, null, 1) + '\n'); const v = Object.values(O); console.log(v.length, 'cards,', v.filter(x => x === 'not seen yet').length, 'not seen yet,', v.filter(x => x.startsWith('EMPTY')).length, 'EMPTY');
}
