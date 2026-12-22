// The pictures of his skins on two builds, pixel for pixel: node scripts/skins-same.cjs <siteA> <siteB> [how many skins]
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const [A, B, N = '8'] = process.argv.slice(2);
  const one = async site => {
    const srv = await serve(path.resolve(site)), { browser, page, errors } = await boot(srv, { level: 'high', nodraw: true, settle: 3000, width: 480, height: 300 });
    const out = await page.evaluate(async n => {
      window.__nodraw = false; renderWorld = () => {};   // (only the pictures are drawn, or software drawing takes minutes)
      const want = KELO_SKINS.map(s => s.id).filter((id, i, l) => i % Math.ceil(l.length / n) === 0);
      KELO_SKINS.forEach(s => { if (!want.includes(s.id)) skinUI.thumbs.set(s.id, 'x'); });
      document.getElementById('btnToggleMenu').click(); document.querySelector('[data-tab="world"]').click(); queueSkinThumbs();
      for (let i = 0; i < 300 && !want.every(id => skinUI.thumbs.has(id)); i++) await new Promise(r => setTimeout(r, 200));
      const r = {};
      for (const id of want) {
        const u = skinUI.thumbs.get(id); if (!u) { r[id] = null; continue; }
        const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        r[id] = [...x.getImageData(0, 0, c.width, c.height).data];
      }
      return r;
    }, Number(N));
    await browser.close(); srv.close(); return { out, errors };
  };
  const a = await one(A), b = await one(B); let bad = 0;
  for (const id in a.out) { const p = a.out[id], q = b.out[id]; let n = 0, worst = 0; if (p && q) for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); if (d) n++; worst = Math.max(worst, d); } if (!p || !q || worst > 0) bad++; console.log(id, p && q ? `different values ${n} of ${p.length}, largest ${worst}, empty ${p.every(v => !v)}` : 'MISSING ' + Boolean(p) + ' ' + Boolean(q)); }
  console.log('page errors', a.errors.length, b.errors.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
