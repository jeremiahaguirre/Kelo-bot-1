// S=<scratch with farm.json> node old-save.cjs <site of main> <this site>: a farm with hens lived and saved on main, then loaded here with the cache off: what he has is the same, how many errors
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { serve } = require('../../../scripts/perf-lib.cjs');
const SAYS = () => { const X = state.farm.mixed || farm2State(); return { money: state.wallet && state.wallet.balance, hens: X.flock.n, dead: X.flock.dead, nestEggs: X.flock.nestEggs, eggs: JSON.stringify(X.store && X.store.eggs || null), feed: state.farm.stock.layerfeed, corn: JSON.stringify(state.farm.bins.corn), herd: (X.herd || []).length, coop: state.farm.buildings.coop && state.farm.buildings.coop.stage, belongings: state.belongings.length, day: state.calendar && state.calendar.epoch }; };
(async () => {
  const [,, A, B] = process.argv, b = await chromium.launch(); let save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), last = null;
  for (const [name, site] of [['main', A], ['here', B]]) {
    const srv = await serve(path.resolve(site)), c = await b.newContext({ viewport: { width: 480, height: 320 } }), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); const cdp = await c.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await p.route('**/*', r => (r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.fulfill({ status: 404, body: '' }))); await p.addInitScript(s => { if (!sessionStorage.getItem('k')) for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('k', 1); localStorage.setItem('kelo-graphics', 'fast'); }, save);
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load', timeout: 120000 }); await p.waitForFunction(() => typeof state !== 'undefined' && state.farm && typeof renderer !== 'undefined' && renderer, null, { timeout: 120000 });
    if (name === 'main') { await p.waitForTimeout(12000); await p.evaluate(() => { const X = farm2State(); for (const k in FARM_BUILDINGS) state.farm.buildings[k] = { ...(state.farm.buildings[k] || {}), stage: 'done', prog: 1 }; X.startedAt = X.startedAt || Date.now(); X.flock.n = 47; X.flock.nestEggs = 13; X.store.eggs = { ...(X.store.eggs || {}), n: 60 }; state.farm.stock.layerfeed = 321; state.wallet.balance = 1234; }); }
    const got = await p.evaluate(SAYS); if (last) { const diff = Object.keys(got).filter(k => JSON.stringify(got[k]) !== JSON.stringify(last[k])); console.log('as it was at once after the loading:', diff.length ? diff.map(k => `${k}: ${last[k]} -> ${got[k]}`).join('; ') : 'all the same'); }
    if (name === 'main') { last = await p.evaluate(f => { savePersistentBrainStateNow(); return null; }, 0).catch(() => null); last = await p.evaluate(SAYS); save = await p.evaluate(() => ({ ...localStorage })); console.log('main:', JSON.stringify(last)); }
    else { await p.waitForTimeout(25000); console.log('here after 25 s:', JSON.stringify(await p.evaluate(SAYS)), 'hens drawn', await p.evaluate(() => [hens.ready, [...farm2V.sprites.values()].filter(s => s.kind === 'hen').length])); }
    console.log(name, 'page errors', errors.length, errors.slice(0, 2)); await c.close(); srv.close();
  }
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
