// How many things in sight have a hidden class of their own in Chrome (V8): every place that reads them is slower for it (BUG-416, BUG-428). The same
// count every time, whatever else the machine does.     node scripts/hidden-classes.cjs <name=siteDir>[,<name=siteDir>...]     SAVE=file.json localStorage of a save
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const save = process.env.SAVE ? JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8')) : {};
(async () => {
  for (const s of process.argv[2].split(',')) {
    const [name, dir] = s.split('='), srv = await serve(path.resolve(dir)), b = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1', '--js-flags=--allow-natives-syntax'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high'); const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, save);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.domElement.style.opacity === '1', null, { timeout: 90000 });
    await p.waitForTimeout(3000);
    console.log(name, await p.evaluate(() => {
      const same = (0, eval)('((a, b) => %HaveSameMap(a, b))'), all = []; scene.traverseVisible(o => all.push(o));
      const kinds = []; for (const o of all) { const k = kinds.find(k => same(k[0], o)); if (k) k[1]++; else kinds.push([o, 1]); }
      return `${all.length} things in sight, ${kinds.length} hidden classes, ${kinds.filter(k => k[1] === 1).length} things alone in theirs`;
    }));
    await b.close(); srv.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
