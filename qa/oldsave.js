// Old-save check: play origin/main for a while (it saves itself), take its localStorage, then open
// integrate/std with exactly that storage and check it loads, keeps what was there, and adds the defaults.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
function serve(root, port) { return new Promise(r => { const s = http.createServer((q, res) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? '/index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }); s.listen(port, () => r(s)); }); }
(async () => {
  const [OLD, NEW] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const s1 = await serve(OLD, 8911);
  let p = await browser.newPage();
  await p.goto('http://localhost:8911/index.html'); await p.waitForTimeout(60000);
  const dump = await p.evaluate(() => { if (typeof savePersistentBrainState === 'function') savePersistentBrainState(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  const before = await p.evaluate(() => ({ diary: state.diaryEntries.length, items: (state.inventory || state.items || []).length, wallet: typeof keloWalletAmount === 'function' ? keloWalletAmount() : null, pos: state.botPos }));
  await p.close(); s1.close();
  console.log('old keys', Object.keys(dump).length, 'before', JSON.stringify(before));
  const s2 = await serve(NEW, 8912);
  p = await browser.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
  await p.addInitScript(d => { if (!sessionStorage.getItem('seeded')) { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); sessionStorage.setItem('seeded', '1'); } }, dump);
  await p.goto('http://localhost:8912/index.html'); await p.waitForTimeout(60000);
  const after = await p.evaluate(() => { const lt = keloLongTermApi.loadLongTerm(localStorage); return { diary: state.diaryEntries.length, items: (state.inventory || state.items || []).length, wallet: typeof keloWalletAmount === 'function' ? keloWalletAmount() : null, pos: state.botPos, loft: lt.laLoftUnlocked, mega: lt.megaProgress, goals: goalsState().open ? goalsState().open.length : (goalsOpen() || []).length, mood: state.moodTitle }; });
  console.log('after', JSON.stringify(after));
  console.log('page errors:', errs.length ? errs.join(' | ') : 'none');
  await browser.close(); s2.close();
})();
