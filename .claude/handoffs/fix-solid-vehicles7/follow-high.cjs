// One job of scripts/all-jobs.cjs followed second by second: where he is, where to, what he says. For a job that fails there:
//   node scripts/all-jobs-follow.cjs --site _site --out <dir> --key do:fuelDepotRefuel [--cap 70] [--step 2000] [--prep farm] [--eval '<js at the end>']
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), L = require('./all-jobs-list.cjs');
const A = { site: '_site', jobs: '3', cap: '900', group: '5' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
if (!A.out) { console.error('--out <dir> is missing'); process.exit(2); }
fs.mkdirSync(A.out, { recursive: true }); const file = path.join(A.out, 'results.json'), R = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
const PAGE = () => {
  const wait = window.__wait = ms => new Promise(r => setTimeout(r, ms)), G = window;
  window.__put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
  // (in LA he is "busy" from the train there to the train back, before a job there and after it: free is, there, done with it, up from his seat and on foot)
  const isFree = () => keloIsFree() || (typeof laTrip !== 'undefined' && laTrip.phase === 'la' && !laTrip.busy && !state.riding && !state.isPracticing && !state.isBuilding && !state.isSleeping && !(typeof walksAwaited !== 'undefined' && walksAwaited > 0));
  G.free = async (s = 120) => { for (let i = 0; i < s * 5 && !isFree(); i++) await wait(200); return isFree(); }; G.wait = wait;
  G.parcel = (name, category) => { state.mailbox.push({ id: 'p' + Date.now(), name, category, from: 'a friend', kind: 'item', at: Date.now() }); if (typeof poCrateArrive === 'function') try { poCrateArrive(); } catch (e) {} };
  G.garden = () => { if (state.gardenPlots) state.gardenPlots.forEach(p => { p.growth = p.growth || 30; }); pcSyncAll(); pcTargets().forEach(t => { t.rec.m = 0.05; t.rec.n = 0.1; }); };
  // a job done piece by piece, as he comes back to it; a plan of many steps: how far it gets
  G.again = async f => { let r; for (let i = 0; i < 60; i++) { state.isPracticing = true; try { r = await f(); } finally { state.isPracticing = false; } if (r === true || r === false || r && typeof r === 'object') return r; await wait(500); } return r; };
  G.plan = async (start, run) => { const s = start(), t = (state.agenda && (state.agenda.tasks || state.agenda) || []).find(q => q && (q === s || q.id === (s && s.id))) || s; if (!t || typeof t !== 'object') return 'no plan: ' + s; let r, same = 0, last = ''; const from = t.step || 0;
    for (let i = 0; i < 40 && same < 3; i++) { if (typeof agendaClosed === 'function' && agendaClosed(t)) return 'whole plan done'; await free(); r = await run(t); const k = (t.step || 0) + JSON.stringify(r); same = k === last ? same + 1 : 0; last = k; await wait(500); }
    return 'step ' + from + ' to ' + (t.step || 0) + ', ' + JSON.stringify(r) + (t.waitingFor ? ' for ' + String(t.waitingFor.label).slice(0, 60) : ''); };
};
async function open(base, b, o) {
  const page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(); page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e.stack || e).slice(0, 200))); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (!/404|GPU stall|WebGL|THREE\./.test(t)) page.errs.push('said: ' + t.slice(0, 160)); } });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, +process.env.SEED || 7); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); }, 'high');
  await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE);
  // (a bare name in the list, findVehicle, is found as the game's own scripts see it)
  await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; window.__all = ' + L.allJobs.toString() + '; 0');
  await page.evaluate(async ({ day, hour, prep, fresh }) => {
    const C = window.__clock; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); window.__own = [decideNextAction, runAutonomousLifeTick]; decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 15000) await C.go(50); window.__done = 0; (async () => { await free(60); await __prepare(prep, wait, __put, { fresh });
      if (prep === 'la') { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; laPenthouseOwned = () => true; await laTripTeleport(); } window.__done = 1; })().catch(e => { window.__done = 'prepare: ' + e.stack; });
    for (let i = 0; i < 6000 && !window.__done; i++) await C.go(1000 / 30); if (window.__done !== 1) throw new Error(String(window.__done || 'never ready').slice(0, 300));
  }, o);
  return page;
}
const one = (page, key, job, cap) => page.evaluate(async ({ key, run, cap, prep }) => {
  const C = window.__clock, r0 = C.real(); let out;
  window.__res = null; if (prep !== 'farm' && prep !== 'farmbare' && prep !== 'la' && !/^walk:|^drive:/.test(key) && !indoorTrip.active && !state.riding) __put(4, -9);
  const t0 = C.now, act = (0, eval)('(async () => (' + run + '))'); act().then(r => { window.__res = { r: r === undefined ? 'undefined' : typeof r === 'string' ? r : JSON.stringify(r) }; }, e => { window.__res = { r: 'ERROR ' + String(e && e.stack || e).slice(0, 220) }; });
  while (!window.__res && C.now - t0 < cap * 1000 && C.real() - r0 < 2400000) await C.go(1000 / 30);
  out = { r: window.__res ? String(window.__res.r).slice(0, 160) : 'still at it', s: Math.round((C.now - t0) / 100) / 10, title: String(state.moodTitle || '').slice(0, 80), says: String(state.speechBubble || '').slice(0, 140), at: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(0)).join(',') };
  let ok = Boolean(window.__res); if (ok) { let fr = null; free(60).then(v => { fr = v; }); while (fr === null) await C.go(1000 / 30); ok = fr; if (!fr) out.after = 'never free again'; } out.free = ok; return out;
}, { key, run: job.run, cap, prep: job.prep });
const good = q => q && !/^(false|still at it|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|not in)/.test(q.r) && !(q.r[0] === '{' && !/"ok":true/.test(q.r));
const same = (a, b) => good(a) === good(b);

(async()=>{ const srv=await serve(path.resolve(A.site)),base=`http://127.0.0.1:${srv.address().port}`,b=await chromium.launch();
 let p=await open(base,b,{day:+(A.day||200),hour:+(A.hour||9),prep:A.prep||''}); const J=await p.evaluate(a=>__all(a),L.ACTS); if(A.prep==='la'){const k=A.key.slice(3);J['la:'+k]={ prep: 'la', run: `(async () => { walletEarn(3000, 'test', 'test'); if (typeof laLifeNow !== 'undefined') laLifeNow.arrivedInAct = false; const r = await LA_ACTIVITIES.find(q => q.key === ${JSON.stringify(k)}).run(laWorld); return r === undefined ? (laLifeNow.arrivedInAct ? 'done' : 'not there') : r; })()` };} const job=A.runfile?{run:fs.readFileSync(A.runfile,'utf8'),prep:A.prep||''}:J[A.key];
 await p.evaluate(e=>{window.__trk=[];const C=window.__clock,t0=C.now;let l=null;setInterval(()=>{const q=state.botPos;try{for(const e of drvLog)if(e.t>(window.__L||0)){window.__L=e.t;if(/held|gave|block|stop|artic|goal-moved|near/.test(e.what))console.log('TRK NOTE '+JSON.stringify(e).slice(0,240));}}catch(e){}console.log('TRK '+((C.now-t0)/1000).toFixed(0)+' '+q.x.toFixed(1)+','+q.z.toFixed(1)+' -> '+state.targetPos.x.toFixed(1)+','+state.targetPos.z.toFixed(1)+(state.riding?' R':'')+(state.isWalking?' w':'')+(state.walkBlocked?' BLOCKED':'')+' '+state.moodTitle+' / '+String(state.speechBubble).slice(0,60));},+e);},A.step||2000);
 p.on('console',m=>{const t=m.text();if(t.startsWith('TRK '))console.log(t.slice(4));}); const r=await one(p,A.key,job,+A.cap); console.log(''); console.log('RESULT '+JSON.stringify(r)); console.log(p.errs.slice(0,5)); if(A.eval)console.log(await p.evaluate(A.eval)); await b.close(); srv.close(); })();