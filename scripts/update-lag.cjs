// How long the Windows app cannot answer (its window, the game's saving) while a game update is copied and checked: desktop/content.js run by itself in Electron, an update
// with one changed file, served here. Longest gap of a 5 ms timer in the app's main process.
//   xvfb-run -a node scripts/update-lag.cjs <_site> [content.js, another to compare]
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), crypto = require('crypto');
if (process.versions.electron) {
  const { app } = require('electron'), [, SITE, MOD] = process.argv.slice(1).filter(a => !a.startsWith('--')); app.setPath('userData', process.env.LAG_DIR);
  app.whenReady().then(async () => { const C = require(MOD); C.chooseContentDir(SITE); await new Promise(r => setTimeout(r, 500)); let last = performance.now(), worst = 0, over = 0; const t = setInterval(() => { const n = performance.now(), d = n - last - 5; worst = Math.max(worst, d); if (d > 50) over++; last = n; }, 5), t0 = performance.now(); const s = await C.checkForContentUpdate(SITE); await new Promise(r => setTimeout(r, 50)); clearInterval(t);
    console.log(`RESULT ${s.state} ${s.error || ''} | ${Math.round(performance.now() - t0)} ms in all, longest without an answer ${Math.round(worst)} ms, over 50 ms ${over} x`); app.exit(0); });
} else (async () => {
  const SITE = path.resolve(process.argv[2] || '_site'), mods = [path.join(__dirname, '../desktop/content.js'), ...process.argv.slice(3).map(q => path.resolve(q))], m = JSON.parse(fs.readFileSync(path.join(SITE, 'content-manifest.json'), 'utf8')), page = Buffer.from(fs.readFileSync(path.join(SITE, 'index.html'), 'utf8') + '<!-- newer -->');
  m.build = 'abcdef0123456789'; m.builtAt = '2099-01-01T00:00:00.000Z'; m.files['index.html'] = { ...m.files['index.html'], sha256: crypto.createHash('sha256').update(page).digest('hex'), size: page.length };
  const srv = http.createServer((q, r) => { if (/manifest/.test(q.url)) return r.end(JSON.stringify(m)); if (/index\.html/.test(q.url)) return r.end(page); r.writeHead(404); r.end(); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  for (const mod of mods) { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lag-')); const out = await new Promise(r => { let o = ''; const p = require('child_process').spawn(require('electron'), [__filename, '--no-sandbox', SITE, mod], { env: { ...process.env, LAG_DIR: dir, KELO_CONTENT_TEST: '1', KELO_CONTENT_BASE: `http://127.0.0.1:${srv.address().port}/` } }); p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('exit', () => r(o)); });
    console.log(path.relative(process.cwd(), mod) + ': ' + ((/RESULT (.*)/.exec(out) || [])[1] || out.slice(-600))); fs.rmSync(dir, { recursive: true, force: true }); }
  srv.close();
})();
