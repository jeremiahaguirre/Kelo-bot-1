// node scripts/skin-visit.cjs <siteDir with skins> <siteDir without> [rounds] [skin]: the first and the second visit, the two sites in turns: from opening the page until he can play
// (the first picture is let go, js/shaderwarm.js), and what the server sent until then and in the 10 s after (MB; text as gzip would send it, as the website does). MBIT=20: a line of that speed, 40 ms away
const path = require('path'), fs = require('fs'), zlib = require('zlib'), { serve } = require('./perf-lib.cjs'), { chromium } = require('playwright');
(async () => {
  const [, , A, B, N = 5, SKIN = 'classic'] = process.argv, dirs = [A, B].map(d => path.resolve(d)), srv = await Promise.all(dirs.map(d => serve(d))), sent = [[], []], sizes = new Map(), T = {}, W = {}, mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const size = (d, u) => { const f = path.join(d, decodeURIComponent(u.split('?')[0]).replace(/\/$/, '/index.html')); if (!sizes.has(f)) { let n = 0; try { const b = fs.readFileSync(f); n = /\.(js|mjs|css|html|json|svg|md|webmanifest)$/.test(f) ? zlib.gzipSync(b).length : b.length; } catch (e) {} sizes.set(f, n); } return sizes.get(f); };
  // (kept by the browser as the website lets it: ten minutes)
  srv.forEach((s, i) => s.prependListener('request', (q, r) => { sent[i].push(q.url); const w = r.writeHead; r.writeHead = function (code, h = {}) { const o = {}; for (const k in h) if (!/^(cache-control|pragma|expires)$/i.test(k)) o[k] = h[k]; r.removeHeader('cache-control'); return w.call(this, code, { ...o, 'cache-control': 'max-age=600' }); }; }));
  for (let r = 0; r < +N; r++) for (const i of r & 1 ? [1, 0] : [0, 1]) {
    const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 320, height: 240 } }), base = `http://127.0.0.1:${srv[i].address().port}`; await ctx.addInitScript(() => { try { localStorage.setItem('kelo-graphics', 'fast'); } catch (e) {} });
    for (const visit of ['first', 'second']) {
      const page = await ctx.newPage(), c = await ctx.newCDPSession(page); if (process.env.MBIT) { await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: process.env.MBIT * 125000, uploadThroughput: 1e6 }); }
      sent[i].length = 0; await page.goto(base + '/index.html', { waitUntil: 'commit', timeout: 120000 });
      const t = await page.evaluate(() => new Promise(ok => { const look = () => { try { if (shaderWarmFirst.t0 && !shaderWarmFirst.hold) return ok(performance.now()); } catch (e) {} setTimeout(look, 10); }; look(); })), n = sent[i].length;
      await page.waitForTimeout(visit === 'first' ? 10000 : 2000); const k = `${visit} visit, ${i ? 'without' : 'with skins'}`, mb = l => l.reduce((a, u) => a + size(dirs[i], u), 0) / 1e6; (T[k] = T[k] || []).push(Math.round(t)); W[k] = `sent until then ${mb(sent[i].slice(0, n)).toFixed(2)} MB in ${n} files, with the time after ${mb(sent[i]).toFixed(2)} MB in ${sent[i].length}; skin files ${sent[i].filter(u => /kelo\/skins/.test(u)).map(u => path.basename(u) + ' ' + (size(dirs[i], u) / 1e3).toFixed(0) + ' KB').join(', ') || 'none'}`;
      if (visit === 'first' && SKIN !== 'classic' && !i) await page.evaluate(id => { state.skins = { owned: ['classic', id], equipped: id, purchases: [] }; savePersistentBrainState(); }, SKIN); await page.close();
    } await browser.close();
  }
  for (const k in T) console.log(`${k}: can play after ${mid(T[k])} ms (quickest ${Math.min(...T[k])}; ${T[k]}); ${W[k]}`); srv.forEach(s => s.close()); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
