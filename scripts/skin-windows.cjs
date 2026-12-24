// node scripts/skin-windows.cjs <siteDir> <out dir> [WxH,WxH] [skin ids]: the skins' windows as they come on the screen (a phone 390x844 and the desktop): the list, the big preview of
// every skin, unlocking one (its message must not lie on the window), and every short message the game has (its words out of js/, a made-up word where one is filled in): is all of it inside the screen, whole, on top of
// everything, with nothing cut off, and does the preview show him. Pictures: <out>/<size>-list|preview|bought|toast.jpg
const path = require('path'), fs = require('fs'); const { serve, boot } = require('./perf-lib.cjs');
const words = [...new Set(fs.readdirSync(path.join(__dirname, '../js')).filter(f => f.endsWith('.js')).flatMap(f => {
  const s = fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), out = [];
  for (const m of s.matchAll(/showToast\((?:[^'"`();]*[?:]\s*)?(['"`])((?:\\.|\$\{[^{}]*\}|(?!\1)[^\\])*)\1/g)) out.push(m[2].replace(/\$\{[^{}]*\}/g, 'Northern Lights').replace(/\\(.)/g, '$1'));
  return out;
}))];
(async () => {
  setTimeout(() => { console.error('too long'); process.exit(1); }, 400000).unref();
  const srv = await serve(path.resolve(process.argv[2])), dir = process.argv[3]; fs.mkdirSync(dir, { recursive: true });
  for (const size of (process.argv[4] || '390x844,1280x720').split(',')) {
    const [width, height] = size.split('x').map(Number), { browser, page, errors } = await boot(srv, { level: 'fast', width, height, settle: 1500, seed: 7 });
    const shot = n => page.screenshot({ path: `${dir}/${size}-${n}.jpg`, type: 'jpeg', quality: 80 });
    await page.evaluate(() => {
      decideNextAction = async () => {}; state.skins = { owned: ['classic'], equipped: 'classic', purchases: [] };
      // what is wrong with a thing on the screen: out of it, covered, or its words cut off
      window.__bad = (el, name) => {
        const r = el.getBoundingClientRect(), o = []; if (!r.width || !r.height) return [name + ' has no size'];
        if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) o.push(`${name} out of the screen ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
        const pe = el.style.pointerEvents; el.style.pointerEvents = 'auto';
        for (const [u, v] of [[0.5, 0.5], [0.1, 0.5], [0.9, 0.5]]) { const h = document.elementFromPoint(r.left + r.width * u, r.top + r.height * v); if (!h || !(h === el || el.contains(h) || h.contains(el))) { o.push(`${name} covered by ${h ? h.id || h.className : 'nothing'}`); break; } }
        el.style.pointerEvents = pe; if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth) o.push(name + ' cut off sideways'); return o;
      };
    });
    await page.evaluate(() => { window.openKeloMenu('world'); renderKeloSkinsPanel(); const g = document.getElementById('skinsGrid'); for (let d = g.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; g.scrollIntoView(); }); await page.waitForTimeout(6000); await shot('list');
    const list = await page.evaluate(() => { const g = document.getElementById('skinsGrid'), o = []; g.querySelectorAll('[data-skin]').forEach(c => { const r = c.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5) o.push(c.dataset.skin + ' card out sideways'); c.querySelectorAll('*').forEach(e => { if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) o.push(`${c.dataset.skin}: "${e.textContent.trim().slice(0, 30)}" cut off`); }); }); return { cards: [...g.querySelectorAll('[data-skin]')].filter(c => c.getBoundingClientRect().height > 40).length, o }; });
    console.log(size, 'the list:', list.cards, 'cards;', list.o.length ? list.o.slice(0, 12).join(' | ') : 'all whole');
    await page.evaluate(() => { window.__world = renderWorld; renderWorld = () => {}; });   // (the town behind the window is not drawn meanwhile: ten times as fast)
    const ids = (process.argv[5] || '').split(',').filter(Boolean).length ? process.argv[5].split(',') : await page.evaluate(() => KELO_SKINS.map(s => s.id)), wrong = []; let seen = 0;
    for (const id of ids) {
      const w = await page.evaluate(async id => {
        openSkinPreview(id); const P = skinUI.preview, cv = document.getElementById('skinPreviewCanvas'), t = performance.now(); let n = 0;
        const him = () => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height; let k = 0, edge = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { k++; if (x < 2 || y < 2 || x > W - 4 || y > H - 4) edge++; } return [k / (W * H / 4), edge]; };
        while (performance.now() - t < 15000 && !(P.fig && (n = him()[0]) > 0.03)) await new Promise(r => setTimeout(r, 60));
        P.spin = 0; let edge = 0; for (const yaw of [0, 1.57, 3.14, 4.71]) { P.yaw = yaw; await new Promise(r => setTimeout(r, 260)); edge = Math.max(edge, him()[1]); }
        const o = [], p = document.querySelector('#skinPreviewDialog .ui-dialog-panel'); o.push(...__bad(p, 'window')); for (const i of ['skinPreviewTitle', 'skinPreviewBlurb', 'skinPreviewRarity', 'btnCloseSkinPreview', 'skinPreviewActions']) o.push(...__bad(document.getElementById(i), i));
        if (n <= 0.03) o.push('he is not in the picture'); if (edge > 2) o.push(`the picture's edge cuts him (${edge})`); P.yaw = 0.5; await new Promise(r => setTimeout(r, 260)); return o;
      }, id);
      if (w.length) wrong.push(id + ': ' + w.join(', ')); else seen++; if (id === 'glacial_frost') await shot('preview');
    }
    console.log(size, 'the big preview:', seen, 'of', ids.length, 'whole;', wrong.join(' | ') || 'none wrong');
    const got = await page.evaluate(async () => { document.querySelector('#skinPreviewActions [data-skin-buy]').click(); for (let i = 0; i < 100 && !document.querySelector('#toastContainer .ui-toast'); i++) await new Promise(r => setTimeout(r, 30)); await new Promise(r => setTimeout(r, 400)); const t = document.querySelector('#toastContainer .ui-toast'); return [state.skins.owned.join(), keloSkinBuilt.skin, t ? t.textContent : 'no message', t ? __bad(t, 'message') : [], t && ['skinPreviewTitle', 'skinPreviewCanvas', 'btnCloseSkinPreview'].filter(i => { const a = t.getBoundingClientRect(), b = document.getElementById(i).getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; }).map(i => 'message over ' + i)]; }); await shot('bought');
    console.log(size, 'unlocked:', JSON.stringify(got));
    const toast = await page.evaluate(async words => {
      renderWorld = window.__world; closeSkinPreview(true); const box = document.getElementById('toastContainer'), o = []; let menu = 0;
      for (const open of [true, false]) { if (!open) document.querySelector('[aria-label="Close menu"], #btnCloseMenu, #btnMenuClose')?.click(); await new Promise(r => setTimeout(r, 400)); for (const w of words) { box.innerHTML = ''; showToast(w); const el = box.lastElementChild; el.style.animation = 'none'; for (const b of __bad(el, open ? 'menu open' : 'game')) o.push(`"${w.slice(0, 40)}" ${b}`); menu++; } }
      box.innerHTML = ''; const long = words.slice().sort((a, b) => b.length - a.length)[0]; showToast(long); showToast('Northern Lights unlocked'); await new Promise(r => setTimeout(r, 500)); return { menu, o };
    }, words); await shot('toast');
    console.log(size, 'short messages:', words.length, 'kinds, shown', toast.menu, 'times;', toast.o.length ? toast.o.length + ' wrong: ' + toast.o.slice(0, 8).join(' | ') : 'all whole and on top'); console.log(size, 'page errors', errors.length, errors.slice(0, 3)); await browser.close();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
