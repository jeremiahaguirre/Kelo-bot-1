// S=<scratch with farm.json> node cost.cjs <siteA> <siteB> <level> [views=field,eye,yard] [rounds=5] [crop]   What the fields' meshes cost to draw, A and B in turn in two open browsers, one working at a time; and what the difference is of a whole frame. PARTS=1: each mesh of B. ARG='{"cut":1}' and the like: cost.play.js. FILL=1 (with cut): the script's own time
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), kids = []; process.on('exit', () => kids.forEach(k => k.kill())); process.on('SIGTERM', () => process.exit(1));
const [A, B, level = 'high', views = 'field,eye,yard', rounds = '5', crop = ''] = process.argv.slice(2), med = v => v.slice().sort((a, b) => a - b)[v.length >> 1], wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const D = [A, B].map((site, i) => { const d = fs.mkdtempSync(path.join(process.env.S, 'co' + i + '-')), p = spawn('node', [path.join(__dirname, '../fix-farm-sheds3/play.cjs'), site, path.join(__dirname, 'cost.play.js'), JSON.stringify({ level, ...(crop ? { crop } : {}), ...JSON.parse(process.env.ARG || '{}') })], { env: { ...process.env, REPL: d, OUT: d + '/o', W: '1280', HH: '720', LEVEL: level, STEP: '50' } }); kids.push(p); let o = ''; p.stdout.on('data', q => { o += q; }); p.stderr.on('data', q => { o += q; }); return { d, open: () => /\nopen/.test(o), o: () => o }; });
  let k = 0; const ask = async (q, js) => { const n = q.d + '/q' + k++; fs.writeFileSync(n + '.tmp', js); fs.renameSync(n + '.tmp', n + '.js'); while (!fs.existsSync(n + '.out')) await wait(20); return JSON.parse(fs.readFileSync(n + '.out', 'utf8')); };
  for (let i = 0; i < 900 && !D.every(q => q.open()); i++) await wait(200);
  if (!D.every(q => q.open())) { console.log('not ready', D.map(q => q.o().slice(-400))); process.exit(1); }
  for (const v of views.split(',')) { const R = [[], []], T = []; for (let r = 0; r < +rounds; r++) for (const i of r % 2 ? [1, 0] : [0, 1]) { const q = await ask(D[i], `COST('${v}')`); R[i].push(q.ms); T[i] = q.tris; }
    const w = await ask(D[0], `WHOLE('${v}')`), diff = R[0].map((a, r) => R[1][r] - a); console.log(`${level} ${crop} ${v}: the fields ${med(R[0]).toFixed(0)} -> ${med(R[1]).toFixed(0)} ms (difference ${med(diff).toFixed(0)}, ${Math.min(...diff).toFixed(0)} to ${Math.max(...diff).toFixed(0)}), a whole frame ${w.toFixed(0)}: ${(med(diff) / w * 100).toFixed(1)} %; triangles ${T.join(' -> ')}`);
    if (process.env.PARTS) console.log('   ' + (await ask(D[1], `PARTS('${v}')`)).join('; ')); }
  if (process.env.FILL) for (const i of [0, 1, 0, 1]) console.log(`${level} fill ${'AB'[i]}: ` + JSON.stringify(await ask(D[i], 'FILL()')));
  process.exit(0);
})();
