// Kelo uses the cash machine, then a game in the arcade, in LA by himself (his own walk to each from a few metres off): how near his right hand comes to the keys
// (metres), where he stood, page errors.   node scripts/la-use.cjs <siteDir>
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2] || '_site')), { browser, page, errors } = await boot(srv, { level: 'fast', nodraw: true, settle: 1500, width: 240, height: 135 });
  await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 300 && !laTripTeleport(); i++) await wait(250);
    await wait(3500);
    const W = laWorld, o = LA_ORIGIN, f = n => +n.toFixed(2), U = window.__u = { log: [], near: 99, title: '' }, B = W.bank.atm, t = new THREE.Vector3(B.x + o.x, B.y, B.z + o.z), v = new THREE.Vector3(); let atm = true;
    const at = () => { const p = indoorTrip.pos || state.botPos; return [f(p.x - o.x), f(p.z - o.z)]; }, cap = laCaption; laCaption = async function (s) { U.log.push([s, at()]); return cap.apply(this, arguments); };
    setInterval(() => { U.title = state.moodTitle; U.at = at(); if (atm) { keloRightHand.localToWorld(v.set(0, -KELO_PALM, 0)); U.near = Math.min(U.near, f(v.distanceTo(t) / LA_U)); } }, 40);
    const put = d => { const p = indoorTrip.pos || state.botPos; p.x = d.x + o.x; p.z = d.z + o.z; state.botPos.x = p.x; state.botPos.z = p.z; };
    (async () => { try { put({ x: W.places.bank.door.x, z: W.places.bank.door.z + 3 }); await laAtm(W); atm = false; U.log.push(['atm done', at()]); state.wallet && typeof state.wallet === 'object' ? state.wallet.balance = 50 : (state.wallet = 50); put(W.places.arcade.door); walletCanAfford = () => true; walletSpend = () => true; await laPlayArcade(W); U.log.push(['arcade done', at()]); } catch (e) { U.log.push('ERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]); } U.end = true; })();
  });
  for (let i = 0; i < 80; i++) { await page.waitForTimeout(1000); if (await page.evaluate(() => window.__u.end)) break; }
  console.log(JSON.stringify(await page.evaluate(() => window.__u)), 'page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
