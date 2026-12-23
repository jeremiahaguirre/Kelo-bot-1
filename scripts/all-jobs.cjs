// EVERY job, chore, activity and trip he can do (scripts/all-jobs-list.cjs), each started once by script on two builds from the same prepared state:
// what it gives back, what he says, how long it takes on the game's own clock. Before every update:
//   npm run build:site && node scripts/all-jobs.cjs --main <main checkout>/_site [--site _site] --out <dir> [--jobs 3] [--only 'regex'] [--cap 900] [--cap2 1800: when alone] [--group 5]
// --level fast|balanced|high: the graphics level (Low when not given; Jeremiah plays on High, where more solid things stand).
// --built n | --late 1: with the landmarks begun, or everything built (see LATER).
// --save file.json (made by play-check.cjs --keep): the jobs on that stored game, nothing prepared.
// --real 700: seconds of real time a job may take at most.
// --seed n (7 when not given): other dice, so other places for the firs outside the town.
// Without --main: one build only. Jobs run --group to a page; one that is not the same on both, or fails, is run again alone in a page of its own on both,
// and that is what counts (--group 1: each alone from the start). Writes <dir>/results.json (kept up as it goes: started again with the same --out it goes on from there; delete it for a fresh
// run) and <dir>/table.md. BLOCKER: works on main, not on the build. QUEUE: works on neither (or the prepared state lacks something: look). SLOWER: over 30 %.
// Exit 1 when there is a blocker.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), L = require('./all-jobs-list.cjs');
const A = { level: 'fast', site: '_site', jobs: '3', cap: '900', cap2: '1800', group: '5' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
if (!A.out && require.main === module) { console.error('--out <dir> is missing'); process.exit(2); }
if (require.main === module) fs.mkdirSync(A.out, { recursive: true }); const file = path.join(A.out || '.', 'results.json'), R = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
// (in the page) --built n: of every landmark the first n stages stand; --late 1: all of them, with the quarry at work and what LA unlocks. Only drawn and solid above Low
const LATER = ({ late, built }) => {
  const api = globalThis.keloLongTermApi, lt = api.liveLongTerm(localStorage), ng = globalThis.keloNextGenApi.liveNextGen(localStorage); if (built) api.MEGA_PROJECTS.forEach(p => { lt.megaProgress[p.id] = Math.min(built, p.steps - 1); });
  if (late) { lt.megaCompleted = api.MEGA_PROJECTS.map(p => p.id); lt.masterworks = 1; lt.laGigs = 1; lt.laFilms = lt.laFilms && lt.laFilms.length ? lt.laFilms : ['A film']; ng.premiereAttended = ng.convertibleUnlocked = ng.secondPet = true; if (state.quarry) state.quarry.stage = Math.max(5, state.quarry.stage || 0); }
};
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
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, +(o.seed || A.seed || 7)); await page.addInitScript(l => { localStorage.setItem('kelo-graphics', l); }, o.level || A.level); const kept = o.save || A.save; if (kept) await page.addInitScript(k => { if (!localStorage.getItem('kelo-kept')) { for (const n in k) localStorage.setItem(n, k[n]); localStorage.setItem('kelo-kept', '1'); } }, JSON.parse(fs.readFileSync(kept)));
  await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE);
  // (a bare name in the list, findVehicle, is found as the game's own scripts see it)
  await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; window.__all = ' + L.allJobs.toString() + '; 0');
  await page.evaluate(async ({ day, hour, prep, fresh, kept }) => {
    const C = window.__clock; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 15000) await C.go(50); window.__done = 0; (async () => { await free(60); if (!kept) await __prepare(prep, wait, __put, { fresh });
      if (prep === 'la') { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; laPenthouseOwned = () => true; await laTripTeleport(); } window.__done = 1; })().catch(e => { window.__done = 'prepare: ' + e.stack; });
    for (let i = 0; i < 6000 && !window.__done; i++) await C.go(1000 / 30); if (window.__done !== 1) throw new Error(String(window.__done || 'never ready').slice(0, 300));
  }, { ...o, kept: Boolean(kept) });
  const w = { late: Boolean(o.late || A.late), built: +(o.built || A.built || 0) }; if (w.late || w.built) { await page.evaluate(LATER, w); await page.evaluate(async () => { for (let i = 0; i < 60; i++) await window.__clock.go(1000 / 30); }); }
  return page;
}
const one = (page, key, job, cap) => page.evaluate(async ({ key, run, cap, prep, real }) => {
  const C = window.__clock, r0 = C.real(); let out;
  window.__res = null; if (prep !== 'farm' && prep !== 'farmbare' && prep !== 'la' && !/^walk:|^drive:/.test(key) && !indoorTrip.active && !state.riding) __put(4, -9);
  const t0 = C.now, act = (0, eval)('(async () => (' + run + '))'); act().then(r => { window.__res = { r: r === undefined ? 'undefined' : typeof r === 'string' ? r : JSON.stringify(r) }; }, e => { window.__res = { r: 'ERROR ' + String(e && e.stack || e).slice(0, 220) }; });
  while (!window.__res && C.now - t0 < cap * 1000 && C.real() - r0 < real * 1000) await C.go(1000 / 30);
  out = { r: window.__res ? String(window.__res.r).slice(0, 160) : 'still at it', s: Math.round((C.now - t0) / 100) / 10, title: String(state.moodTitle || '').slice(0, 80), says: String(state.speechBubble || '').slice(0, 140), at: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(0)).join(',') };
  let ok = Boolean(window.__res); if (ok) { let fr = null; free(60).then(v => { fr = v; }); while (fr === null) await C.go(1000 / 30); ok = fr; if (!fr) out.after = 'never free again'; } out.free = ok; return out;
}, { key, run: job.run, cap, prep: job.prep, real: +(A.real || 700) });
const good = q => q && !/^(false|still at it|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)/.test(q.r) && !(q.r[0] === '{' && !/"ok":true/.test(q.r));
const same = (a, b) => good(a) === good(b);
module.exports = { open, one, good, LATER };
if (require.main === module) (async () => {
  const sites = { build: A.site, ...(A.main ? { main: A.main } : {}) }, base = {}, srvs = []; for (const s in sites) { const v = await serve(path.resolve(sites[s])); srvs.push(v); base[s] = `http://127.0.0.1:${v.address().port}`; }
  const b = await chromium.launch(), save = () => fs.writeFileSync(file, JSON.stringify(R, null, 1)), J = {}, t00 = Date.now();
  { const p = await open(base.build, b, { day: 200, hour: 9, prep: '' }); Object.assign(J, await p.evaluate(a => __all(a), L.ACTS)); await p.context().close(); const q = await open(base.build, b, { day: 200, hour: 9, prep: 'la' });
    for (const k of await q.evaluate(() => LA_ACTIVITIES.map(a => a.key))) J['la:' + k] = { prep: 'la', run: `(async () => { walletEarn(3000, 'test', 'test'); if (typeof laLifeNow !== 'undefined') laLifeNow.arrivedInAct = false; const r = await LA_ACTIVITIES.find(q => q.key === ${JSON.stringify(k)}).run(laWorld); return r === undefined ? (laLifeNow.arrivedInAct ? 'done' : 'not there') : r; })()` }; await q.context().close(); }
  const keys = Object.keys(J).filter(k => !A.only || new RegExp(A.only).test(k)); console.log(keys.length, 'jobs, listed in', Math.round((Date.now() - t00) / 1000), 's');
  const runAll = async (tasks) => { let n = 0; const go = async () => { while (tasks.length) { const { s, list, alone } = tasks.shift(), o = J[list[0]]; let page = null;
    for (const k of list) { try { if (!page) page = await open(base[s], b, { day: o.day || 200, hour: o.hour || 9, prep: o.prep || '', fresh: Boolean(o.fresh) }); page.errs.length = 0; const r = await one(page, k, J[k], alone ? +A.cap2 : +A.cap); if (page.errs.length) r.errs = [...new Set(page.errs)].slice(0, 3); r.alone = alone; (R[k] = R[k] || {})[s] = r; if (!r.free) { await page.context().close(); page = null; } }
      catch (e) { if (!b.isConnected()) return; (R[k] = R[k] || {})[s] = { r: 'PAGE ' + String(e.message).slice(0, 200), s: 0, alone }; try { if (page) await page.context().close(); } catch (x) {} page = null; } save(); }
    if (page) await page.context().close(); if (!(++n % 10)) console.log(Math.round((Date.now() - t00) / 60000), 'min,', tasks.length, 'pages to go'); } };
    await Promise.all(Array.from({ length: +A.jobs }, go)); };
  const by = {}; keys.forEach(k => { const j = J[k]; (by[[j.prep, j.day, j.hour, j.fresh]] = by[[j.prep, j.day, j.hour, j.fresh]] || []).push(k); });
  const first = []; for (const g in by) for (const s in sites) { const list = by[g].filter(k => !(R[k] && R[k][s])); for (let i = 0; i < list.length; i += +A.group) first.push({ s, list: list.slice(i, i + +A.group), alone: +A.group === 1 }); } await runAll(first);
  const slow = q => A.main && good(q.build) && good(q.main) && q.build.s > 20 && q.build.s > 1.3 * q.main.s, again = [];
  for (const k of keys) { const q = R[k]; for (const s in sites) if (!q[s].alone && (!same(q.build, q[s]) || !good(q.build) || A.main && !same(q.build, q.main) || slow(q))) again.push({ s, list: [k], alone: true }); } console.log(again.length, 'to run again alone'); await runAll(again);
  const T = { BLOCKER: [], QUEUE: [], SLOWER: [], 'better than main': [], good: [] }; for (const k of keys) { const q = R[k], g = good(q.build), m = A.main ? good(q.main) : g; T[g && m ? (slow(q) ? 'SLOWER' : 'good') : g ? 'better than main' : m && A.main ? 'BLOCKER' : 'QUEUE'].push(k); }
  const cell = v => String(v || '').replace(/\|/g, '/').replace(/\n/g, ' '), row = k => { const q = R[k], f = v => (v ? `${cell(v.r)} | ${v.s}` : '- | -'); return `| ${k} | ${f(q.main)} | ${f(q.build)} | ${cell(q.build.title)}: ${cell(q.build.says).slice(0, 110)} (${q.build.at})${q.build.errs ? ' **' + cell(q.build.errs[0]).slice(0, 120) + '**' : ''}${q.build.after ? ' ' + q.build.after : ''} |`; };
  fs.writeFileSync(path.join(A.out, 'table.md'), Object.entries(T).map(([n, l]) => `## ${n}: ${l.length}\n\n` + (l.length ? '| job | main gives | s | build gives | s | on the build he says (where) |\n|---|---|---|---|---|---|\n' + l.map(row).join('\n') + '\n' : '')).join('\n'));
  console.log(Object.entries(T).map(([n, l]) => n + ' ' + l.length).join(', '), 'in', Math.round((Date.now() - t00) / 60000), 'min'); T.BLOCKER.forEach(k => console.log('BLOCKER', k, '| main', R[k].main.r, '| build', R[k].build.r, '|', R[k].build.says));
  await b.close(); srvs.forEach(s => s.close()); process.exit(T.BLOCKER.length ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1200)); process.exit(3); });
