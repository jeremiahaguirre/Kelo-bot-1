// Picture check for render optimisations: freezes one moment of the game and draws it with setting A, with A again (the
// noise) and with setting B, then compares the pixels. A and B are lines of JS run in the page.
//   node scripts/perf-shots.cjs <siteDir> <outDir> <balanced|high|fast> <areas> "<js A>" "<js B>" [setup js]
// Views: each area by day (12:30) and by night (01:00), or HOURS=7,9,16 for other times. Prints the changed pixels and the largest channel difference (0-255).
const path = require('path'), fs = require('fs');
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'balanced', AREAS = 'town,workshop,northyard,la', A = '', B = '', SETUP = ''] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: Number(process.env.W || 640), height: Number(process.env.H || 400) });
  if (SETUP) await page.evaluate(SETUP);
  let bad = 0;
  for (const name of AREAS.split(',')) {
    await holdArea(page, name);
    await page.waitForTimeout(Number(process.env.SETTLE || 8000)); // chunks merge, models arrive
    for (const [when, hour] of (process.env.HOURS || '12.5,1').split(',').map(h => [h === '12.5' ? 'day' : h === '1' ? 'night' : 'h' + h, Number(h)])) {
      const r = await page.evaluate(({ hour, A, B }) => {
        // All in one go: no timer or frame of the game can run in between
        const now = performance.now(), pn = performance.now, rnd = Math.random;
        performance.now = () => now; Math.random = () => 0.5; window.__nodraw = false;
        try {
          applySkyForHour(hour, 200);
          for (let i = 0; i < 40; i++) { updateRealism(clock.elapsedTime, 0); lookFrame(now); }
          const grab = () => { const c = renderer.domElement, k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); return { url: k.toDataURL(), d: x.getImageData(0, 0, k.width, k.height).data }; };
          const draw = n => { for (let i = 0; i < n; i++) { if (typeof lookAOPass !== 'undefined' && lookAOPass) lookAOPass.lastViewMatrix.elements[0] = NaN; renderWorld(); } return grab(); };
          const cmp = (p, q) => { let n = 0, max = 0; const at = [], w = renderer.domElement.width; for (let i = 0; i < p.length; i += 4) { const m = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (m) { n++; if (at.length < 6) at.push([(i / 4) % w, Math.floor(i / 4 / w), m]); } if (m > max) max = m; } return { changed: n, max, of: p.length / 4, at }; };
          (0, eval)(A); draw(3); const a = draw(1), a2 = draw(1);
          (0, eval)(B); draw(3); const b = draw(1);
          (0, eval)(A);
          return { noise: cmp(a.d, a2.d), diff: cmp(a.d, b.d), a: a.url, b: b.url };
        } finally { performance.now = pn; Math.random = rnd; window.__nodraw = true; }
      }, { hour, A, B });
      for (const k of ['a', 'b']) fs.writeFileSync(path.join(OUT, `${LEVEL}-${name}-${when}-${k}.png`), Buffer.from(r[k].split(',')[1], 'base64'));
      const ok = r.diff.changed <= r.noise.changed && r.diff.max <= r.noise.max; if (!ok) bad++;
      console.log(`${LEVEL} ${name} ${when}: noise ${r.noise.changed} px max ${r.noise.max}; A-B ${r.diff.changed} of ${r.diff.of} px max ${r.diff.max} ${ok ? 'SAME' : 'DIFFERENT at ' + JSON.stringify(r.diff.at)}`);
    }
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
