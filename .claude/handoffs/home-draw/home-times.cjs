// What a really drawn picture of home costs, two builds side by side, in the manner of LA's scripts/perf-drawn.cjs: both pages open, one standing still while the other draws,
// a one-point read after each picture, A B B A in turn. Software GL: only for comparing. Nothing else may run.
//   node home-times.cjs <siteA> <siteB|-> <fast|balanced|high> [places|all] [rounds, 6: two pictures of each a round]
// SWAP=1: B's page is opened first. HOUR=11 DOY=180 RAIN=1. REPL=<folder>: stays open; <name>.json {"spots"?, "rounds"?, "js"?, "jsB"?, "cuts"?: {name:[off,on]}, "shots"?: folder, "hour"?, "rain"?, "doy"?} -> <name>.out; end.json ends it
const path = require('path'), fs = require('fs'), { open, to, PLACES } = require('./home-page.cjs');
const [A, B, LEVEL = 'fast', WHICH = 'all', ROUNDS = '6'] = process.argv.slice(2);
const TEN = 'town,above,yard,shop,north,farm,quarry,beach,woods,airfield';
const med = v => { v = v.slice().sort((a, b) => a - b); return v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; }, wait = ms => new Promise(r => setTimeout(r, ms)), pc = q => `${q >= 1 ? '+' : ''}${((q - 1) * 100).toFixed(1)}`;
const shoot = p => p.page.evaluate(() => __shoot());
async function round(pages, job) {
  const lines = [], say = s => { lines.push(s); console.log(s); }, [a, b] = pages;
  for (const name of job.spots) {
    const at = await Promise.all(pages.map(p => to(p, PLACES[name] || name))); for (const p of pages) { if (job.shots) { fs.mkdirSync(job.shots, { recursive: true }); fs.writeFileSync(`${job.shots}/${name}-${p.name}.jpg`, Buffer.from((await p.page.evaluate(() => { __rw(); return renderer.domElement.toDataURL('image/jpeg', 0.92); })).split(',')[1], 'base64')); } }
    if (b && job.rounds && !job.cuts) { const T = { a: [], b: [] }; for (let i = 0; i < job.rounds; i++) for (const k of i % 2 ? 'baab' : 'abba') T[k].push(await shoot(k === 'a' ? a : b)); say(`${name.padEnd(9)} A ${med(T.a).toFixed(0)} B ${med(T.b).toFixed(0)} ms, median ${pc(med(T.b) / med(T.a))} least ${pc(Math.min(...T.b) / Math.min(...T.a))} %   draws ${at[0][0]}/${at[1][0]} tris ${(at[0][1] / 1e3) | 0}k/${(at[1][1] / 1e3) | 0}k${at[0][2] === at[1][2] ? '' : '  LENS ' + at[0][2] + ' / ' + at[1][2]}`); }
    for (const [cut, [off, on]] of Object.entries(job.cuts || {})) { const p = b || a, T = { w: [], o: [] }; for (let i = 0; i < job.rounds; i++) for (const k of i % 2 ? 'wo' : 'ow') { await p.page.evaluate(k === 'o' ? off : on); await shoot(p); T[k].push(await shoot(p), await shoot(p)); } await p.page.evaluate(on); say(`${name.padEnd(9)} ${cut}: with ${med(T.w).toFixed(0)} without ${med(T.o).toFixed(0)} ms, median ${pc(med(T.w) / med(T.o))} least ${pc(Math.min(...T.w) / Math.min(...T.o))} %   draws ${at.at(-1)[0]}`); }
    if (job.each) for (const p of pages) say(`${name} ${p.name} ${JSON.stringify(await p.page.evaluate(job.each))}`);
  }
  return lines.join('\n');
}
(async () => {
  const L = [A, B].map((s, i) => [s, 'AB'[i]]).filter(q => q[0] && q[0] !== '-'), pages = []; for (const [s, n] of process.env.SWAP ? L.slice().reverse() : L) { const p = await open(s, LEVEL); p.name = n; pages.push(p); } pages.sort((p, q) => (p.name < q.name ? -1 : 1));
  const list = w => (w === 'all' ? TEN : w).split(',').filter(Boolean); if (WHICH !== 'none') await round(pages, { spots: list(WHICH), rounds: +ROUNDS, shots: process.env.OUT });
  const R = process.env.REPL; if (R) { fs.mkdirSync(R, { recursive: true }); console.log('open'); for (;;) {
    const f = fs.readdirSync(R).find(n => /\.json$/.test(n)); if (!f) { await wait(300); continue; } let job; try { job = JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { await wait(200); continue; } fs.unlinkSync(path.join(R, f)); if (f === 'end.json') break; let out = '';
    try { for (const [p, js] of [...pages.map(p => [p, job.js]), [pages.at(-1), job.jsB]]) if (js) out += p.name + ' ' + JSON.stringify(await p.page.evaluate(js)) + '\n'; if (job.spots) out += await round(pages, { rounds: +ROUNDS, ...job, spots: list(job.spots.join ? job.spots.join() : job.spots) }); } catch (e) { out += 'error ' + e.message; }
    fs.writeFileSync(path.join(R, f.replace(/json$/, 'out')), out + '\n');
  } }
  for (const p of pages) { if (p.errors.length) console.log(p.name, 'page errors', p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.browser.close(); } process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
