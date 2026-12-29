// What he has in his hands under every card (BUG-689), out of scripts/all-jobs.cjs --hands 1:
//   node scripts/hands-table.cjs <out dir>... [--all]
// One line a card he STANDS under for 2 s or more and that names something done with a thing: seconds, how much of them his hands were empty, what he
// held, what lay by his palms. EMPTY: more than half of it empty-handed; OFF: what he "holds" is more than 20 cm off his palms.
const fs = require('fs'), path = require('path'), dirs = process.argv.slice(2).filter(a => !a.startsWith('--')), all = process.argv.includes('--all');
const DOES = /\b(eat|tast|try|trying|drink|sip|having a|brush|read|writ|jot|note|paint|draw|sketch|water|sweep|mop|wip|clean|wash|polish|wax|dig|shovel|rak|hoe|mow|plow|play|strum|photo|draw|cut|saw|prun|chop|split|hammer|nail|screw|bolt|weld|solder|cook|stir|bak|pour|fish|carv|dust|spray|plant|pick|feed|treat|fill|scoop|measur|grind|sharpen|greas|pack|unwrap|unpack|arrang|build|repair|servic|chang|tighten|lighting|buying|ticket|plug|stargaz|telescope|juggl|kite)/i;
const T = {}, m = (o, k, v) => { o[k] = (o[k] || 0) + v; };
for (const d of dirs) { const R = JSON.parse(fs.readFileSync(path.join(d, 'results.json'))); for (const j in R) { const h = R[j].build && R[j].build.hands; if (h) for (const t in h) { const q = T[t] || (T[t] = { still: 0, empty: 0, held: {}, near: {}, off: {}, clip: {}, jobs: new Set() }); q.jobs.add(j); q.still += h[t].still; q.empty += h[t].empty; for (const k of ['held', 'near', 'off', 'clip']) for (const n in h[t][k]) m(q[k], n, h[t][k][n]); } } }
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ') || '-';
const L = Object.entries(T).filter(([t, q]) => q.still >= 2 && (all || DOES.test(t))).map(([t, q]) => ({ t, q, bad: Object.values(q.off).reduce((a, b) => a + b, 0) > 0.25 * q.still ? 'OFF' : q.empty > 0.5 * q.still ? 'EMPTY' : 'ok' })).sort((a, b) => a.bad.localeCompare(b.bad) || b.q.still - a.q.still);
console.log('| | card | s | empty s | in his hands | by his palms | off | movement | job |\n|---|---|---|---|---|---|---|---|---|');
for (const { t, q, bad } of L) console.log(`| ${bad} | ${t} | ${q.still.toFixed(0)} | ${q.empty.toFixed(0)} | ${top(q.held)} | ${top(q.near)} | ${top(q.off)} | ${top(q.clip)} | ${[...q.jobs].slice(0, 2).join('; ')} |`);
console.log(`${L.length} cards; ${L.filter(x => x.bad === 'EMPTY').length} EMPTY, ${L.filter(x => x.bad === 'OFF').length} OFF`);
