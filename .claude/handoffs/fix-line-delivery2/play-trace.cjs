// node play.cjs <site> <expression run in the page> [cap game s] [cut game s] [expression after the reload]: the page of scripts/all-jobs.cjs, and a log of what he does, what holds him and by what
const fs = require('fs'), path = require('path'), root = path.resolve('/home/user/Kelo-bot-1'), { chromium } = require('playwright'), { serve } = require(root + '/scripts/perf-lib.cjs'), { CLOCK } = require(root + '/scripts/solid-check.cjs'), L = require(root + '/scripts/all-jobs-list.cjs');
const src = fs.readFileSync(root + '/scripts/all-jobs.cjs', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
const open = new Function('CLOCK', 'L', cut('const PAGE = ', 'const one = ') + '; return open;')(CLOCK, L);
(async () => {
  const [site, run, cap = '900', cut, then] = process.argv.slice(2), srv = await serve(path.resolve(site)), b = await chromium.launch(); let ctx = null; const nc = b.newContext.bind(b); b.newContext = async o => ctx || (ctx = await nc(o));
  const play = async (run, cap) => {
    const page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: 200, hour: 9, prep: '' });
  page.on('console', m => { if (/^LOG/.test(m.text())) console.log(m.text().slice(4)); });
  const out = await page.evaluate(async ({ run, cap }) => {
    const C = window.__clock, log = [], r0 = C.real(); let res = null, title = '', held = solid.held, lastBy = '', gave = null; __put(4, -9);
    const t0 = C.now, at = () => { const p = indoorTrip.active && indoorTrip.pos || state.botPos; return [p.x - WORKSHOP_SITE.x, p.z - WORKSHOP_SITE.z].map(v => +v.toFixed(2)).join(','); }, say = window.__say = s => console.log('LOG ' + `${((C.now - t0) / 1000).toFixed(1)} [${at()}] ${s}`);
    (0, eval)('(async () => (' + run + '))')().then(r => { res = JSON.stringify(r) || 'undefined'; }, e => { res = 'ERROR ' + e.stack; });
    while (res === null && C.now - t0 < cap * 1000 && C.real() - r0 < 3400000) { await C.go(1000 / 30);
      if (state.moodTitle !== title) say(title = state.moodTitle);
      if (solid.held !== held) { held = solid.held; const o = solid.hit && solid.hit.o; if (o) { const c = []; for (let q = o; q && q !== scene; q = q.parent) c.push(q.name || q.type); const by = c.join('<'); if (by !== lastBy) { lastBy = by; const w = new THREE.Box3().setFromObject(o), S = WORKSHOP_SITE; say('HELD BY ' + by + ' box ' + [w.min.x - S.x, w.max.x - S.x, w.min.z - S.z, w.max.z - S.z, w.min.y, w.max.y].map(v => v.toFixed(2)) + ' path ' + JSON.stringify((indoorTrip.path || []).slice(0, 3).map(p => [+(p.x - S.x).toFixed(2), +(p.z - S.z).toFixed(2)]))); } } }
      if (solid.gave && solid.gave !== gave) { gave = solid.gave; say('GAVE UP ' + JSON.stringify(gave)); }
    }
    say('END ' + res); return log;
  }, { run, cap: +cap });
    console.log(out.join('\n')); console.log('page:', [...new Set(page.errs)].slice(0, 5).join('\n')); await page.close();
  };
  // (closed as F5 does it: only what is saved stays)
  await play(run, cut ? cut : cap); if (cut) { console.log('--- RELOAD'); ctx.on('console', m => { if (/^LOG (TRACE|JUMP)/.test(m.text())) console.log(m.text()); }); await ctx.addInitScript(() => { let last = null, n = 0; const t = () => { try { if (typeof theForklift === 'function' && state && keloGroup) { const v = theForklift(), m = v && vehicleMeshes[v.id]; if (m) { const p = [m.position.x, m.position.z], k = keloGroup.position; if (last) { const d = Math.hypot(p[0] - last[0], p[1] - last[1]); if (d > 0.6) console.log('LOG JUMP forklift ' + d.toFixed(2)); } last = p; if (n++ % 30 === 0) console.log('LOG TRACE ' + [Math.round(performance.now() / 1000), 'forklift', ...p.map(q => q.toFixed(2)), 'he', k.x.toFixed(2), k.z.toFixed(2), 'riding', state.riding === v.id, 'on forks', v.flLine || '-', JSON.stringify((state.workshop.line || {}).laser), state.moodTitle].join(' ')); } } } catch (e) {} requestAnimationFrame(t); }; requestAnimationFrame(t); }); await play(then, cap); } await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
