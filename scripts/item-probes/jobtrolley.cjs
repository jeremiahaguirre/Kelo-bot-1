// A whole machine job with its supplies on the shop trolley: out of the Storehouse, to the Workshop, the job, the empty trolley home (BUG-104).
// NODE_PATH=$(npm root -g) [DRY=1] node scripts/item-probes/jobtrolley.cjs SITE PORT [machine key] [reload: load | push | arms | down | back | none] [most seconds of game time]
// (rendering off, free will paused, the page's own clock: 30 even frames a game second; reload: the page is read again in the middle of loading / pushing there / pushing home,
// then he is left alone until all is put away, and the job is started again)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), liveClock = require('../live-clock.cjs');
const [, , ROOT, PORT, KEY = 'sla', RELOAD = 'none', MOST = '1500'] = process.argv;
const T = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(+PORT);
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), page = await (await browser.newContext({ viewport: { width: 160, height: 100 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(liveClock);
  await page.route('**/*', r => r.request().url().startsWith(`http://localhost:${PORT}`) ? r.continue() : r.request().url().includes('wikipedia') ? r.fulfill({ body: '{"query":{"search":[]}}', contentType: 'application/json' }) : r.fulfill({ status: 404, body: '' }));
  const calm = async () => {
    await page.waitForFunction(() => typeof state === 'object' && typeof worldObstacles !== 'undefined' && worldObstacles.length > 20 && typeof trolleys === 'object' && trolleys.east, null, { timeout: 300000 });
    await page.evaluate(DRY => {
      if (DRY) window.snowLies = () => false;
      window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
      for (const k of ['runFamiliarRoutineTick', 'startProject', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'researchSnowTravel']) if (window[k]) window[k] = async () => false;
      ensureCalendar(); state.calendar.startHour = 11 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay();
      window.__f = () => new Promise(r => requestAnimationFrame(r));
      window.__free = () => keloIsFree() && !indoorTrip.active && !state.isWalking && !state.isBusy && !state.isPracticing;
      window.__watch = async (stop, most) => {
        const t = trolleys.east, U = 1.6, out = { marks: [], jumps: [], palms: 0, toteHands: 0 }, t0 = performance.now(); let was = null, mk0 = '';
        while (performance.now() - t0 < most * 1000) {
          await __f(); state.health = state.fullness = state.hydration = state.energy = 100;
          const s = Math.round((performance.now() - t0) / 1000) + 's ', a = keloGroup.position.clone(), W = t.group.position.clone(), inside = indoorTrip.active, on = t.pushing && !t.easeFrom;
          if (was && !inside && !was.inside) {
            const d = a.distanceTo(was.a) / U, w = W.distanceTo(was.W) / U;
            if (d > 0.36) out.jumps.push(s + 'him ' + (d * 100).toFixed(0) + ' cm ' + state.moodTitle);
            if (w > (t.pushing ? 0.25 : 0.06)) out.jumps.push(s + 'trolley ' + (w * 100).toFixed(0) + ' cm ' + state.moodTitle);
          }
          if (on) out.palms = Math.max(out.palms, +(trolleyPalmsOff(t) / U * 100).toFixed(1));
          // the tote (BUG-240): one at all times, never a jump, his hands at it while he picks it up and sets it down
          const all = []; scene.traverse(o => { if (o.userData.box && o.userData.itemName === TROLLEY_TOTE) all.push(o); });
          const tt = all[0], Q = tt ? tt.getWorldPosition(new THREE.Vector3()) : null, fl = tt && tt.parent === keloGroup;
          if (all.length !== 1) out.jumps.push(s + all.length + ' totes ' + state.moodTitle);
          if (Q && was && was.Q) {
            const q = Q.distanceTo(was.Q) / U, him = a.distanceTo(was.a) / U;
            if (q > Math.max(0.25, him + 0.2)) out.jumps.push(s + 'tote ' + (q * 100).toFixed(0) + ' cm ' + state.moodTitle);
            // (it moves without the trolley or him: how far are his palms from its box)
            if (q > 0.004 && !(t.tote === tt)) { const bx = new THREE.Box3().setFromObject(tt.userData.box, true), h = [keloLeftHand, keloRightHand].map(h => bx.distanceToPoint(keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3()))) / U * 100); const far = Math.max(...h); if (far > out.toteHands) { out.toteHands = +far.toFixed(1); out.toteHandsAt = s + state.moodTitle + (keloHand.up ? ' up' : keloHand.down ? ' down' : ' carries'); } }
          }
          was = { a, W, inside, Q };
          const mk = `${t.pushing ? 'pushes' : 'trolley stands @' + W.x.toFixed(1) + ',' + W.z.toFixed(1)} | tote ${t.tote ? 'on it, ' + (t.tote.children.length - 1) : toteAt.shelf ? 'shelf' : toteAt.down ? 'down' + (toteAt.down.visible ? '' : ' (hidden)') : '-'} | holds ${jobToolInHand()} | ${inside ? 'indoors | ' : ''}${state.moodTitle}`;
          if (mk !== mk0) { mk0 = mk; out.marks.push(s + mk); }
          if (stop(t)) { out.stopped = true; break; }
        }
        return Object.assign(out, { secs: Math.round((performance.now() - t0) / 1000), jumpN: out.jumps.length, jumps: out.jumps.slice(0, 8), now: __facts() });
      };
      window.__facts = () => ({ trolleyAt: JSON.stringify(state.trolleyAt || {}), at: ['x', 'z'].map(k => +trolleys.east.group.position[k].toFixed(2)), out: storeCopiesOut().map(c => c.name), kept: { ...workshopState().kept }, holds: jobToolInHand(), things: [...state.belongings.map(b => b.name), ...state.toolInventory].length });
      window.__job = async key => { const def = WORKSHOP_MACHINES[key]; await __f(); window.__res = undefined; runMachineJob(key, {}).then(r => { window.__res = r === undefined ? 'undefined' : r; }, e => { window.__res = 'ERR ' + e.stack; }); };
      window.__warp = true;
    }, Boolean(process.env.DRY));
  };
  const say = (h, o) => console.log(h, JSON.stringify(o, null, 1).slice(0, 14000));
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 420000, waitUntil: 'domcontentloaded' });
  await calm();
  await page.waitForFunction(() => __free(), null, { timeout: 300000 });
  await page.evaluate(key => {
    const def = WORKSHOP_MACHINES[key]; workshopState().known[def.learnAs || key] = { at: Date.now(), from: [def.name] };
    for (const k of jobNeeds(def)) if (!supplyOwned(k)) state.belongings.push({ name: WORKSHOP_SUPPLIES[k].ask, at: Date.now() });
    syncStoreCopies(); invalidateStoreCache(); return __job(key);
  }, KEY);
  const done = `window.__res !== undefined && toteAt.shelf && !keloHand.down && !t.pushing && !(state.trolleyAt && state.trolleyAt.east) && !state.isBusy`;
  const stop = { none: done, arms: "jobToolInHand() === TROLLEY_TOTE && !keloHand.up", load: 't.tote && t.tote.children.length > 2', down: 'toteAt.down && !indoorTrip.active && window.__res !== undefined', push: 't.pushing && Math.abs(state.botPos.x - 12.6) > 12', back: `window.__res !== undefined && t.pushing && Math.abs(state.botPos.x - trolleyAtWorkshop().x) > 8` }[RELOAD];
  const run = s => page.evaluate(([s, m]) => __watch(new Function('t', 'return ' + s), m), [s, +MOST]);
  say('FIRST', { ...(await run(stop)), res: await page.evaluate(() => String(window.__res)) });
  if (RELOAD !== 'none') {
    await page.evaluate(() => { savePersistentBrainStateNow(); });
    await page.reload({ waitUntil: 'domcontentloaded' }); await calm();
    say('LOADED', await page.evaluate(() => ({ ...__facts(), tote: JSON.stringify(state.trolleyTote), deck: Boolean(trolleys.east.tote), shelf: Boolean(toteAt.shelf), him: state.botPos })));
    say('LEFT ALONE', await run('__free() && !(state.trolleyAt && state.trolleyAt.east) && !storeCopiesToPutBack().length && toteAt.shelf'));
    if (!/back|down/.test(RELOAD)) { await page.evaluate(k => __job(k), KEY); say('AGAIN', { ...(await run(done)), res: await page.evaluate(() => String(window.__res)) }); }
  }
  console.log('errors', errors.length, errors[0] || ''); await browser.close(); srv.close();
})().catch(e => { console.log(e.stack); process.exit(1); });
