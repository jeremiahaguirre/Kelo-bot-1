// S=<scratch with farm.json> node frames.cjs <siteA> <siteB> <level> [views] [rounds=8] [crop]   Really drawn frames (the software GL), A and B in turn, 6 at a time; the middle of all, and of each round's B/A
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const [A, B, level = 'high', views = 'field,eye,yard', rounds = '8', crop = ''] = process.argv.slice(2), med = v => v.slice().sort((a, b) => a - b)[v.length >> 1], wait = ms => new Promise(r => setTimeout(r, ms));
const kids = []; process.on('exit', () => kids.forEach(k => k.kill())); process.on('SIGTERM', () => process.exit(1));
(async () => {
  const D = [A, B].map((site, i) => { const d = fs.mkdtempSync(path.join(process.env.S, 'fr' + i + '-')); const p = spawn('node', [path.join(__dirname, '../fix-farm-sheds3/play.cjs'), site, path.join(__dirname, 'frames-setup.play.js'), crop ? `{"crop":"${crop}"}` : '{}'], { env: { ...process.env, REPL: d, OUT: d + '/o', W: process.env.W || '480', HH: process.env.HH || '270', LEVEL: level, STEP: '50' } }); kids.push(p); let o = ''; p.stdout.on('data', q => { o += q; }); p.stderr.on('data', q => { o += q; }); return { d, p, open: () => /\nopen/.test(o), o: () => o }; });
  const ask = async (q, js, k) => { fs.writeFileSync(q.d + '/' + k + '.tmp', js); fs.renameSync(q.d + '/' + k + '.tmp', q.d + '/' + k + '.js'); while (!fs.existsSync(q.d + '/' + k + '.out')) await wait(30); return JSON.parse(fs.readFileSync(q.d + '/' + k + '.out', 'utf8')); };
  for (let i = 0; i < 900 && !D.every(q => q.open()); i++) await wait(200);
  if (!D.every(q => q.open())) { console.log('not ready', D.map(q => q.o().slice(-400))); process.exit(1); }
  for (const v of views.split(',')) { const R = [[], []], all = [[], []], cpu = [[], []], last = [];
    for (let r = 0; r < +rounds; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) { const q = await ask(D[i], `FRAMES('${v}', 6)`, v + r); R[i].push(med(q.t)); all[i].push(...q.t); cpu[i].push(...q.cpu); last[i] = q; }
    const ratio = R[0].map((a, r) => R[1][r] / a).sort((a, b) => a - b);
    console.log(`${level} ${v}: ${med(all[0]).toFixed(1)} -> ${med(all[1]).toFixed(1)} ms (rounds ${((med(ratio) - 1) * 100).toFixed(1)} %, ${((ratio[ratio.length >> 2] - 1) * 100).toFixed(1)} to ${((ratio[(ratio.length * 3) >> 2] - 1) * 100).toFixed(1)}); submitting ${med(cpu[0]).toFixed(2)} -> ${med(cpu[1]).toFixed(2)}; crops' own script ${last[0].fill.toFixed(3)} -> ${last[1].fill.toFixed(3)} ms; triangles ${last[0].tris} -> ${last[1].tris}, calls ${last[0].calls} -> ${last[1].calls}`); }
  D.forEach(q => { fs.writeFileSync(q.d + '/end.js', ''); }); await wait(1500); process.exit(0);
})();
