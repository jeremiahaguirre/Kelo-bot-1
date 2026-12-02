// On agent/la merged with main (map2026): locked state, a real train trip there on the home map's own station,
// a purchase, an acting job, the train home, purchases unpacked at home; page errors throughout
const { open } = require('./lib');
(async () => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const G = await open({ port: 8930, dsf: 2 }); const { page, errors, shot } = G;
  log('locked', JSON.stringify(await page.evaluate(() => { let n = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) n++; }); return { unlocked: laUnlocked(), laObjects: n, station: railHomeStationInfo ? Boolean(railHomeStationInfo()) : 'no fn' }; })));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.15; walletEarn(5000, 'test', 'test money'); laLife = async () => {}; });
  log('station', JSON.stringify(await page.evaluate(() => { const s = laHomeStation(); return s && { own: s.own, name: s.name, line: s.line.length, entrance: s.entrance }; })));
  const wait = async (want, maxS) => { let last = ''; for (let i = 0; i < maxS; i++) { const ph = await page.evaluate(() => laTripPhase()); if (ph !== last) { log('phase', ph); last = ph; } if (ph === want) return true; await page.waitForTimeout(1000); } return false; };
  await page.evaluate(() => { window.__trip = laTripStart('test'); });
  log('reached LA', await wait('la', 900));
  await shot('merged-arrive-LA');
  const before = await page.evaluate(() => ({ bal: walletBalance(), bag: laState().bag.length, roles: (laState().roles || []).length, unstored: (state.unstoredItems || []).length }));
  log('before', JSON.stringify(before));
  log('shop', JSON.stringify(await page.evaluate(async () => { const id = 'starLane', s = laWorld.shops[id]; const it = s.catalog.find(c => c.kind !== 'food' && walletCanAfford(c.price)); await laGoTo(id); const ok = await laShopVisit(id, it && it.id); return { ok, item: it && it.name }; })));
  log('acting', JSON.stringify(await page.evaluate(async () => { const a = LA_ACTIVITIES.find(x => x.key === 'studio:act'); try { await a.run(laWorld); return { ok: true }; } catch (e) { return { ok: false, err: e.message }; } })));
  const mid = await page.evaluate(() => ({ bal: walletBalance(), bag: laState().bag.map(b => b.name), roles: (laState().roles || []).map(r => r.title || r.id) }));
  log('after shop+acting', JSON.stringify(mid));
  await page.evaluate(() => { window.__ret = laTripReturn(); });
  log('home', await wait('home', 900));
  await page.waitForTimeout(3000);
  await shot('merged-back-home');
  log('at home', JSON.stringify(await page.evaluate(() => { let n = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) n++; }); return { laWorld: Boolean(laWorld), laObjects: n, bag: laState().bag.length, unstoredTail: (state.unstoredItems || []).slice(-3), stubs: (laState().stubs || []).length, busy: state.isBusy, camLayers: camera.layers.mask }; })));
  log('errors', errors.length, errors.slice(0, 6));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
