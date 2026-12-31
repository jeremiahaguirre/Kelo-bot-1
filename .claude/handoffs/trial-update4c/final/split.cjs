// node split.cjs <machines> [open s = 45] [real s for a second of the game's clock = 0.28]: the entries of part1-4.txt (and grown.txt, their lines marked "G ") shared out over so many machines, longest first, each entry on one
// machine only; prints how long each would take with two pages at a time, and writes share-<i>.txt / share-grown-<i>.txt. Seconds from live's counts (../../live-count), from join21's for the grown game; an entry without one: 300 s. (0.28 measured 2026-12-31 on 4 cores, two pages at a time: seven garage jobs, 7115 s of the clock, in 19 min)
const fs = require('fs'), path = require('path'), D = __dirname, rd = f => fs.readFileSync(path.join(D, f), 'utf8').trim().split('\n').filter(Boolean), js = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const [m, open = 45, rate = 0.28] = process.argv.slice(2).map(Number), T = {}, G = {};
for (const i of [1, 2, 3, 4]) for (const [k, e] of Object.entries(js(`../../live-count/live-${i}.json`).entries)) T[k] = e.s;
for (const [k, e] of Object.entries(js('../join21/grown-new.json'))) G[k] = (e.build || e).s;
const all = [...[1, 2, 3, 4].flatMap(i => rd(`part${i}.txt`)).map(k => ({ k, s: T[k] })), ...rd('grown.txt').map(k => ({ k, g: 1, s: G[k] }))], seen = new Set(), none = all.filter(e => !Number.isFinite(e.s)).length;
for (const e of all) { const id = (e.g ? 'G ' : '') + e.k; if (seen.has(id)) throw new Error('twice: ' + id); seen.add(id); e.r = open + rate * (Number.isFinite(e.s) ? e.s : 300); }
all.sort((a, b) => b.r - a.r); const M = Array.from({ length: m }, () => ({ r: 0, l: [] })); for (const e of all) { const q = M.reduce((a, b) => (b.r < a.r ? b : a)); q.r += e.r; q.l.push(e); }
if (M.reduce((n, q) => n + q.l.length, 0) !== all.length) throw new Error('lost one');
console.log(`${all.length} entries (${none} with no time known), ${(all.reduce((n, e) => n + e.r, 0) / 3600).toFixed(1)} h one after the other`);
M.forEach((q, i) => { fs.writeFileSync(path.join(D, `share-${i + 1}.txt`), q.l.filter(e => !e.g).map(e => e.k).join('\n') + '\n'); fs.writeFileSync(path.join(D, `share-grown-${i + 1}.txt`), q.l.filter(e => e.g).map(e => e.k).join('\n') + '\n'); console.log(`machine ${i + 1}: ${q.l.length} entries, ${q.l.filter(e => e.g).length} of them grown, two pages at a time ${(Math.max(q.r / 2, q.l[0].r) / 3600).toFixed(1)} h; longest ${q.l[0].k} ${(q.l[0].r / 60).toFixed(0)} min`); });
