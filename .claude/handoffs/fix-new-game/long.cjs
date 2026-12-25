// A long run without drawing, on the clock of scripts/solid-check.cjs, that STOPS at the moment he is shut in and answers questions there.
// node long.cjs <_site> <expression or @file run in the page> <clock hours> <out folder>     (SAVE=<file.json>: that stored game, loaded as after a reload; HOUR=9, DAY=200, STOPS=1: how many gave-up walks near home it stops at)
// Every 30 clock min localStorage goes to <out>/save.json. At the stop: write JavaScript to <out>/ask.js, the answer comes in <out>/answer.txt; "GO" goes on, "END" ends.
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '../../..'), { chromium } = require('playwright'), { serve } = require(root + '/scripts/perf-lib.cjs'), { CLOCK } = require(root + '/scripts/solid-check.cjs'), L = require(root + '/scripts/all-jobs-list.cjs');
const src = fs.readFileSync(root + '/scripts/all-jobs.cjs', 'utf8').replace('await __prepare(prep, wait, __put, { fresh });', m => (process.env.SAVE ? '' : m)), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), open = new Function('CLOCK', 'L', cut('const PAGE = ', 'const one = ') + '; return open;')(CLOCK, L);
(async () => {
  const [site, what, hours = '12', out = '/tmp/long'] = process.argv.slice(2), run = what[0] === '@' ? fs.readFileSync(what.slice(1), 'utf8') : what; fs.mkdirSync(out, { recursive: true });
  const srv = await serve(path.resolve(site)), b = await chromium.launch(), nc = b.newContext.bind(b); b.newContext = async o => { const c = await nc(o); if (process.env.SAVE) await c.addInitScript(s => { if (!window.__in) { window.__in = 1; for (const k in s) localStorage.setItem(k, s[k]); } }, JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8'))); return c; };
  const page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: +(process.env.DAY || 200), hour: +(process.env.HOUR || 9), prep: '' });
  const log = s => { fs.appendFileSync(out + '/log.txt', s + '\n'); }; page.on('console', m => { if (/^LOG/.test(m.text())) log(m.text().slice(4)); });
  await page.evaluate(run => {
    const C = window.__clock, R = window.__R = { res: null, t0: C.now, title: '', stop: null, stops: 0 }; if (!window.__in) __put(4, -9);
    const at = () => { const p = indoorTrip.active && indoorTrip.pos || state.botPos; return `${p.x.toFixed(2)},${p.z.toFixed(2)}${indoorTrip.active ? ' in ' + (indoorTrip.site && indoorTrip.site.key) : ''}`; };
    window.__say = s => console.log(`LOG ${((C.now - R.t0) / 3600000).toFixed(3)} h [${at()}] ${s}`);
    const g = walkGiveUp; walkGiveUp = function (why) { if (window.__noStop) { __say('GAVE UP ' + why); return g.call(this, why); } const t = { ...state.targetPos }; __say(`GAVE UP ${why} to ${t.x.toFixed(1)},${t.z.toFixed(1)} | ${state.moodTitle}`); if (why === 'no-path' && Math.hypot(state.botPos.x - HOUSE.x, state.botPos.z - HOUSE.z) < 9) R.stop = { why, t, from: { ...state.botPos } }; return g.call(this, why); };
    (0, eval)('(async () => (' + run + '))')().then(r => { R.res = JSON.stringify(r) || 'undefined'; }, e => { R.res = 'ERROR ' + e.stack; });
    window.__some = async (n, h) => { const r0 = C.real(); for (let i = 0; i < n && R.res === null && !R.stop && C.now - R.t0 < h * 3600000; i++) { await C.go(1000 / 30); if (state.moodTitle !== R.title) __say(R.title = state.moodTitle); } const s = R.stop; if (s) { R.stop = null; __say('STOPPED ' + JSON.stringify(s)); } return { h: (C.now - R.t0) / 3600000, stop: s, res: R.res, real: C.real() - r0 }; };
  }, run);
  let saved = 0, stops = 0; const r0 = Date.now(), most = +(process.env.STOPS || 1);
  for (;;) {
    const q = await page.evaluate(h => __some(3000, h), +hours);
    if (q.h - saved >= 0.5) { saved = q.h; fs.writeFileSync(out + '/save.json', JSON.stringify(await page.evaluate(() => { try { saveState(); } catch (e) {} return { ...localStorage }; }))); log(`-- ${q.h.toFixed(2)} h after ${Math.round((Date.now() - r0) / 1000)} s`); }
    if (q.stop && stops++ < most) {
      fs.writeFileSync(out + '/fault.json', JSON.stringify(await page.evaluate(() => { try { saveState(); } catch (e) {} return { ...localStorage }; }))); fs.writeFileSync(out + '/STOPPED', JSON.stringify(q)); let end = false;
      for (;;) { await new Promise(r => setTimeout(r, 300)); if (!fs.existsSync(out + '/ask.js')) continue; const s = fs.readFileSync(out + '/ask.js', 'utf8').trim(); fs.unlinkSync(out + '/ask.js'); if (s === 'GO') break; if (s === 'END') { end = true; break; }
        let a; try { a = await page.evaluate(async s => { const v = await (0, eval)(s); return typeof v === 'string' ? v : JSON.stringify(v); }, s); } catch (e) { a = 'ERROR ' + e.message; } fs.writeFileSync(out + '/answer.tmp', String(a)); fs.renameSync(out + '/answer.tmp', out + '/answer.txt'); }
      if (end) break;
    }
    if (q.res !== null || q.h >= +hours) { log(`END ${q.res} at ${q.h.toFixed(2)} h`); break; }
  }
  log('page errors: ' + [...new Set(page.errs)].slice(0, 8).join(' | ')); await b.close(); srv.close(); fs.writeFileSync(out + '/DONE', '');
})().catch(e => { console.error(e); process.exit(1); });
