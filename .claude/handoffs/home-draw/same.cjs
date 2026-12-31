// The same picture with the order of drawing and without, dot by dot, the page standing still. node same.cjs <site> <fast|balanced|high> <places> <out folder>   (places: name=js;name=js, or names of home-times.cjs)
// COND='[{"n":"day","h":11,"doy":180},{"n":"snow","h":11,"doy":20},{"n":"rain","h":15,"doy":110,"rain":1}]'. Every spot that differs is cut out four times enlarged: without | with | where
const path = require('path'), fs = require('fs'), H = require('./home-page.cjs'); const [site, level, which, out] = process.argv.slice(2);
const cond = JSON.parse(process.env.COND || '[{"n":"day","h":11,"doy":180}]');
(async () => { fs.mkdirSync(out, { recursive: true }); const p = await H.open(site, level); let bad = 0;
  for (const c of cond) { await p.page.evaluate(c => { window.__h = c.h; ensureCalendar().startDayOfYear = c.doy; rainOverride = Boolean(c.rain); if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); }, c); await H.wait(c.settle || 6000);
    for (const name of which.split(',')) { const t = await H.to(p, H.PLACES[name] || name);
      const r = await p.page.evaluate(async () => {
        const g = renderer.getContext(), w = renderer.domElement.width, h = renderer.domElement.height, px = off => { window.KELO_DRAW_ORDER_OFF = off; homeDrawFrame(); renderer.shadowMap.needsUpdate = true; __rw(); renderer.setRenderTarget(null); const a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a; };
        px(true); const a = px(true), a2 = px(true), b = px(false); window.KELO_DRAW_ORDER_OFF = false; const late = {}; scene.traverseVisible(o => { if (o.isMesh && o.keloDraw && o.keloDraw.place >= 1e4) late[o.name || o.type] = (late[o.name || o.type] || 0) + 1; });
        let self = 0, n = 0, n8 = 0, most = 0; const C = 40, cell = new Map(), D = new Uint8Array(w * h);
        for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])), s = Math.max(Math.abs(a[i] - a2[i]), Math.abs(a[i + 1] - a2[i + 1]), Math.abs(a[i + 2] - a2[i + 2])); if (s) self++; if (d && !s) { n++; most = Math.max(most, d); D[i / 4] = d; if (d > 8) { n8++; const k = Math.floor((i / 4 % w) / C) + ',' + Math.floor(Math.floor(i / 4 / w) / C); cell.set(k, (cell.get(k) || 0) + 1); } } }
        const worst = [...cell].sort((x, y) => y[1] - x[1]).slice(0, 6), pic = a => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h); for (let y = 0; y < h; y++) I.data.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; x.putImageData(I, 0, 0); return c; };
        const A = pic(a), B = pic(b), dd = new Uint8Array(w * h * 4); for (let i = 0; i < D.length; i++) if (D[i]) { dd[i * 4] = 255; dd[i * 4 + 1] = D[i]; } const E = pic(dd);
        const S = document.createElement('canvas'), Z = 4, Q = 60; S.width = 3 * Q * Z + 20; S.height = Math.max(1, worst.length) * (Q * Z + 8); const x = S.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#fff'; x.fillRect(0, 0, S.width, S.height);
        worst.forEach(([k], i) => { const [u, v] = k.split(',').map(Number), sx = Math.min(w - Q, Math.max(0, u * C - 10)), sy = Math.min(h - Q, Math.max(0, h - (v + 1) * C - 10)); [A, B, E].forEach((c, j) => x.drawImage(c, sx, sy, Q, Q, j * (Q * Z + 10), i * (Q * Z + 8), Q * Z, Q * Z)); });
        return { self, n, n8, most, worst: worst.map(([k, c]) => { const [u, v] = k.split(',').map(Number); return `${u * C},${h - (v + 1) * C}:${c}`; }), late, sheet: worst.length ? S.toDataURL('image/png') : null, full: B.toDataURL('image/jpeg', 0.9) };
      });
      const f = `${out}/${c.n}-${name.replace(/\W+/g, '_').slice(0, 30)}`; if (r.sheet) fs.writeFileSync(f + '-cuts.png', Buffer.from(r.sheet.split(',')[1], 'base64')); fs.writeFileSync(f + '.jpg', Buffer.from(r.full.split(',')[1], 'base64')); if (r.n8) bad++;
      console.log(`${c.n} ${name}: draws ${t[0]}, by itself ${r.self}, differ ${r.n}, over 8: ${r.n8}, most ${r.most} ${r.worst.join(' ')}${process.env.LATE ? ' ' + JSON.stringify(r.late) : ''}`);
    } }
  if (p.errors.length) console.log('page errors', p.errors.length, p.errors.slice(0, 3)); console.log(bad, 'places with dots over 8'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
