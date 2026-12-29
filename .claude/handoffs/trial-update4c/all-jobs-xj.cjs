// EVERY job, chore, activity and trip he can do (scripts/all-jobs-list.cjs), each started once by script on two builds from the same prepared state:
// what it gives back, what he says, how long it takes on the game's own clock. Before every update:
//   npm run build:site && node scripts/all-jobs.cjs --main <main checkout>/_site [--site _site] --out <dir> [--jobs 3] [--only 'regex'] [--cap 900] [--cap2 3600: when alone] [--group 5] [--la 1: with the LA expansion] [--seed 7: the dice] [--list 1: only their names] [--touch 1: also what he and his vehicles stand in, by job, as scripts/solid-check.cjs measures it, and which jobs touch more than on main]
// Without --main: one build only. Jobs run --group to a page; one that is not the same on both, or fails, is run again alone in a page of its own on both,
// and that is what counts (--group 1: each alone from the start). Writes <dir>/results.json (kept up as it goes: started again with the same --out it goes on from there; delete it for a fresh
// run) and <dir>/table.md. BLOCKER: works on main, not on the build. OUT OF TIME: the build was still at it, that says NOTHING, not even beside a main that was too (a tire change lost at 1910 s was missed that way): play it again with a longer --cap2. QUEUE: works on neither (or the prepared state lacks something: look). SLOWER: over 30 %.
// Exit 1 when there is a blocker.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), L = require('./all-jobs-list.cjs');
const A = { site: '_site', jobs: '3', cap: '900', cap2: '3600', group: '5' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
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
  // a vehicle out to a place on the valley's roads (with an implement hitched, farm) and home to its bay: 'true ...' only when both went and it stands in its bay again
  G.__round = async (name, impl) => { const v = state.vehicles.find(q => q.name === name); if (!v) return 'no such: ' + name; const T = window.__clock, x0 = v.x, z0 = v.z, t0 = T.now, sec = t => ((T.now - t) / 1000).toFixed(0);
    if (impl) { farmBusy = 'mixed'; state.isPracticing = true; let h; try { h = await farmHitch(v, impl); if (state.riding) await farmUnboard(v); } finally { state.isPracticing = false; farmBusy = null; } if (h !== true) return 'not hitched: ' + JSON.stringify(h); await free(); }
    const r = await driveVehicle(v, { x: 100, z: -22 }, 'A drive'), d = Math.hypot(v.x - 100, v.z + 22), out = sec(t0), t1 = T.now; await free(60); const h = await returnVehicleHome(v), off = Math.hypot(v.x - x0, v.z - z0);
    return (r !== false && h !== false && d < 20 && off < 6) + ' there ' + r + ' ' + d.toFixed(1) + ' u off ' + out + ' s, home ' + JSON.stringify(h) + ' ' + off.toFixed(1) + ' u off ' + sec(t1) + ' s'; };
  // a job done piece by piece, as he comes back to it; a plan of many steps: how far it gets
  G.again = async f => { let r; for (let i = 0; i < 60; i++) { state.isPracticing = true; try { r = await f(); } finally { state.isPracticing = false; } if (r === true || r === false || r && typeof r === 'object') return r; await wait(500); } return r; };
  G.plan = async (start, run) => { const s = start(), t = (state.agenda && (state.agenda.tasks || state.agenda) || []).find(q => q && (q === s || q.id === (s && s.id))) || s; if (!t || typeof t !== 'object') return 'no plan: ' + s; let r, same = 0, last = ''; const from = t.step || 0;
    for (let i = 0; i < 40 && same < 3; i++) { if (typeof agendaClosed === 'function' && agendaClosed(t)) return 'whole plan done'; await free(); r = await run(t); const k = (t.step || 0) + JSON.stringify(r); same = k === last ? same + 1 : 0; last = k; await wait(500); }
    return 'step ' + from + ' to ' + (t.step || 0) + ', ' + JSON.stringify(r) + (t.waitingFor ? ' for ' + String(t.waitingFor.label).slice(0, 60) : ''); };
};
async function open(base, b, o) {
  const page = await (await b.newContext({ viewport: { width: 320, height: 200 }, serviceWorkers: 'block' })).newPage(); page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e.stack || e).slice(0, 200))); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (!/404|GPU stall|WebGL|THREE\./.test(t)) page.errs.push('said: ' + t.slice(0, 400)); } });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, +A.seed || 7);
  await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' }); await page.evaluate(PAGE);
  // (a bare name in the list, findVehicle, is found as the game's own scripts see it)
  await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; window.moreJobs = ' + L.moreJobs.toString() + '; window.__all = ' + L.allJobs.toString() + '; 0');
  await page.evaluate(async ({ day, hour, prep, fresh, la }) => {
    const C = window.__clock; window.alert = () => {}; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 15000) await C.go(50); window.__done = 0; (async () => { await free(60); if (la) { await ensureLaLoaded(); laSetUnlocked(true, 'test'); await wait(3000); } await __prepare(prep, wait, __put, { fresh });
      if (prep === 'la') { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; laPenthouseOwned = () => true; await laTripTeleport(); } window.__done = 1; })().catch(e => { window.__done = 'prepare: ' + e.stack; });
    for (let i = 0; i < 6000 && !window.__done; i++) await C.go(1000 / 30); if (window.__done !== 1) throw new Error(String(window.__done || 'never ready').slice(0, 300));
  }, o);
  if (A.touch === '1') { for (const f of ['solid-page.js', 'solid-page-out.js']) await page.evaluate(fs.readFileSync(path.join(__dirname, f), 'utf8')); await page.evaluate(() => { const C = window.__clock, S = window.__solid, go = C.go; S.real = C.real; C.go = async ms => { await go(ms); S.frame(ms); }; }); }
  return page;
}
const one = (page, key, job, cap) => page.evaluate(async ({ key, run, cap, prep }) => {
  const RC=[]; let RL=0; const RI=setInterval(()=>{ try{ const c=window.__clock.now; if(c-RL<100) return; const F=state.farm; 
    if(F&&F.hitch&&state.riding===F.hitch.vid){ const m=farmImplMeshes[F.hitch.impl]; if(m&&Math.abs(m.position.x-310)<16&&Math.abs(m.position.z+22)<8){ RL=c; const b=new THREE.Box3().setFromObject(m), h=m.rotation.y, vm=vehicleMeshes[state.riding]; let deep=0,at=null; m.updateMatrixWorld(true); const v=new THREE.Vector3(); m.traverse(o=>{ if(!o.isMesh||!o.visible) return; const p=o.geometry.attributes.position; for(let i=0;i<p.count;i+=3){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); const d=getAnalyticalGroundHeight(v.x,v.z)-v.y; if(d>deep){deep=d;at=[v.x,v.y,v.z].map(q=>+q.toFixed(2)).join()} } });
      RC.push(['tool',F.hitch.impl,m.position.x.toFixed(1),m.position.z.toFixed(1),'y',m.position.y.toFixed(2),'yaw',h.toFixed(2),'pitch',m.rotation.x.toFixed(2)+'/'+m.rotation.z.toFixed(2),'veh rot',vm.rotation.x.toFixed(2)+'/'+vm.rotation.z.toFixed(2),'deep',deep.toFixed(2),at].join(' ')); } }
    if(state.riding&&c-(window.__tl||0)>=1000){ const b=state.botPos; if(b.x>300&&b.z<-200){ window.__tl=c; RL=c; const me=drvRiding(), tj=manState.traj; RC.push(['at',(c/1000).toFixed(0),b.x.toFixed(1)+','+b.z.toFixed(1),'h'+(state.botRotY||0).toFixed(2),'v'+(+drvState.speed||0).toFixed(1),'to',state.targetPos.x.toFixed(1)+','+state.targetPos.z.toFixed(1),tj?'man'+tj.length+'@'+(manState.i|0)+(tj[manState.i|0]&&tj[manState.i|0].rev?'R':''):'-',F&&F.hitch&&F.hitch.impl,'out',String(state.moodTitle).slice(0,40),state.walkBlocked?JSON.stringify(state.walkBlocked).slice(0,80):''].join(' ')); } } const v=state.riding&&state.vehicles.find(q=>q.id===state.riding), arm=plantBarrier.arm; if(v&&arm){ const p=vehicleMeshes[v.id].position; if(Math.abs(p.x-arm.position.x)<20&&Math.abs(p.z-arm.position.z+4)<14){ RL=c; RC.push(['arm',arm.position.x.toFixed(1)+','+arm.position.z.toFixed(1),'up',plantBarrier.up,'rot',arm.rotation.x.toFixed(2),'veh',p.x.toFixed(1)+','+p.z.toFixed(1),'v',(+drvState.speed||0).toFixed(1),'t',(c/1000).toFixed(1)].join(' ')); } } }catch(e){ if(RC.length<3) RC.push(String(e)); } },40);

  const C = window.__clock, r0 = C.real(); let out;
  const S = window.__solid; if (S) { S.step = key; S.walked = 0; S.done.length = 0; S.events.clear(); S.hits.clear(); }
  window.__res = null; if (prep !== 'farm' && prep !== 'farmbare' && prep !== 'la' && !/^walk:|^drive:/.test(key) && !indoorTrip.active && !state.riding) __put(4, -9);
  const t0 = C.now, act = (0, eval)('(async () => (' + run + '))'); act().then(r => { window.__res = { r: r === undefined ? 'undefined' : typeof r === 'string' ? r : JSON.stringify(r) }; }, e => { window.__res = { r: 'ERROR ' + String(e && e.stack || e).slice(0, 220) }; });
  while (!window.__res && C.now - t0 < cap * 1000 && C.real() - r0 < 3000000) await C.go(1000 / 30);
  out = { r: window.__res ? String(window.__res.r).slice(0, 3000) : 'still at it', s: Math.round((C.now - t0) / 100) / 10, title: String(state.moodTitle || '').slice(0, 80), says: String(state.speechBubble || '').slice(0, 140), at: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(0)).join(',') };
  clearInterval(RI); out.rc=RC;
  let ok = Boolean(window.__res); if (ok) { let fr = null; free(60).then(v => { fr = v; }); while (fr === null) await C.go(1000 / 30); ok = fr; if (!fr) out.after = 'never free again'; } out.free = ok;
  if (S) { const q = S.report(), sum = f => +q.events.filter(f).reduce((n, e) => n + e.s, 0).toFixed(2), veh = e => /^vehicle/.test(e.who); out.touch = { he: sum(e => e.who === 'he'), veh: sum(veh), other: sum(e => e.who !== 'he' && !veh(e)), walked: q.walked, ev: q.events.sort((a, b) => b.s - a.s).slice(0, 6).map(e => [e.who, e.at.join(), e.s, e.cm].join(' ')), on: q.hits.filter(h => !/^(seated|lying|boarding|climbing)/.test(h.how)).sort((a, b) => b.s - a.s).slice(0, 4).map(h => [h.vehicle || 'he', h.what.slice(0, 60), h.at.join(), h.cm, h.s].join(' | ')) }; }
  return out;
}, { key, run: job.run, cap, prep: job.prep });
const good = q => q && !/^(false|still at it|turned-back|machine out of reach|failed|ERROR|PAGE|undefined$|null$|"?not[- ]|"?no[- ]|"?cannot|"?busy|"?truck-|"?control|"?needs|"?stopped|"?learning|"?nothing|"?interrupted|not in)/.test(q.r) && !(q.r[0] === '{' && !/"ok":true/.test(q.r));
const same = (a, b) => good(a) === good(b);
(async () => {
  const sites = { build: A.site, ...(A.main ? { main: A.main } : {}) }, base = {}, srvs = []; for (const s in sites) { const v = await serve(path.resolve(sites[s])); srvs.push(v); base[s] = `http://127.0.0.1:${v.address().port}`; }
  const b = await chromium.launch(), save = () => fs.writeFileSync(file, JSON.stringify(R, null, 1)), J = {}, t00 = Date.now();
  { const p = await open(base.build, b, { day: 200, hour: 9, prep: '' }); Object.assign(J, await p.evaluate(a => __all(a), L.ACTS)); await p.context().close(); const q = await open(base.build, b, { day: 200, hour: 9, prep: 'la' });
    for (const k of await q.evaluate(L.laPlaces)) for (const kuber of [false, true]) J['la place:' + k + (kuber ? ' by Kuber' : '')] = { prep: 'la', run: `(async () => { walletEarn(3000, 'test', 'test'); return laErrand(${JSON.stringify(k)}, ${kuber}); })()` };
    for (const k of await q.evaluate(() => LA_ACTIVITIES.map(a => a.key))) J['la:' + k] = { prep: 'la', run: `(async () => { walletEarn(3000, 'test', 'test'); if (typeof laLifeNow !== 'undefined') laLifeNow.arrivedInAct = false; const r = await LA_ACTIVITIES.find(q => q.key === ${JSON.stringify(k)}).run(laWorld); return r === undefined ? (laLifeNow.arrivedInAct ? 'done' : 'not there') : r; })()` }; await q.context().close(); }
  if (process.env.XJ) Object.assign(J, require(process.env.XJ));
  const keys = Object.keys(J).filter(k => !A.only || new RegExp(A.only).test(k)); console.log(keys.length, 'jobs, listed in', Math.round((Date.now() - t00) / 1000), 's'); if (A.list) { console.log(keys.join('\n')); process.exit(0); }
  const runAll = async (tasks) => { let n = 0; const go = async () => { while (tasks.length) { const { s, list, alone } = tasks.shift(), o = J[list[0]]; let page = null;
    for (const k of list) { try { if (!page) page = await open(base[s], b, { day: o.day || 200, hour: o.hour || 9, prep: o.prep || '', fresh: Boolean(o.fresh), la: A.la === '1' }); page.errs.length = 0; const r = await one(page, k, J[k], alone ? +A.cap2 : +A.cap); if (page.errs.length) r.errs = [...new Set(page.errs)].slice(0, 3); r.alone = alone; (R[k] = R[k] || {})[s] = r; if (!r.free) { await page.context().close(); page = null; } }
      catch (e) { if (!b.isConnected()) return; (R[k] = R[k] || {})[s] = { r: 'PAGE ' + String(e.message).slice(0, 200), s: 0, alone }; try { if (page) await page.context().close(); } catch (x) {} page = null; } save(); }
    if (page) await page.context().close(); if (!(++n % 10)) console.log(Math.round((Date.now() - t00) / 60000), 'min,', tasks.length, 'pages to go'); } };
    await Promise.all(Array.from({ length: +A.jobs }, go)); };
  const by = {}; keys.forEach(k => { const j = J[k]; (by[[j.prep, j.day, j.hour, j.fresh]] = by[[j.prep, j.day, j.hour, j.fresh]] || []).push(k); });
  const first = []; for (const g in by) for (const s in sites) { const list = by[g].filter(k => !(R[k] && R[k][s])); for (let i = 0; i < list.length; i += +A.group) first.push({ s, list: list.slice(i, i + +A.group), alone: +A.group === 1 }); } await runAll(first);
  const slow = q => A.main && good(q.build) && good(q.main) && q.build.s > 20 && q.build.s > 1.3 * q.main.s, again = [];
  for (const k of keys) { const q = R[k]; for (const s in sites) if (!q[s].alone && (!same(q.build, q[s]) || !good(q.build) || A.main && !same(q.build, q.main) || slow(q))) again.push({ s, list: [k], alone: true }); } console.log(again.length, 'to run again alone'); await runAll(again);
  const T = { BLOCKER: [], 'OUT OF TIME': [], QUEUE: [], SLOWER: [], 'better than main': [], good: [] }; for (const k of keys) { const q = R[k], g = good(q.build), m = A.main ? good(q.main) : g; T[/^still/.test(q.build.r) ? 'OUT OF TIME' : g && m ? (slow(q) ? 'SLOWER' : 'good') : g ? 'better than main' : m && A.main ? 'BLOCKER' : 'QUEUE'].push(k); }
  const more = A.touch === '1' && A.main ? keys.filter(k => R[k].build.touch && R[k].main.touch).map(k => ({ k, b: R[k].build.touch, m: R[k].main.touch })).filter(q => q.b.he > q.m.he + 0.05 || q.b.veh > q.m.veh + 0.05).sort((p, q) => q.b.he + q.b.veh - q.m.he - q.m.veh - (p.b.he + p.b.veh - p.m.he - p.m.veh)) : [];
  if (A.touch === '1') { const tot = (s, w) => keys.reduce((n, k) => n + (R[k][s] && R[k][s].touch ? R[k][s].touch[w] : 0), 0).toFixed(2); for (const s in sites) console.log('touches', s, 'he', tot(s, 'he'), 's, vehicles', tot(s, 'veh'), 's'); more.forEach(q => console.log('TOUCHES MORE', q.k, '| main he', q.m.he, 'veh', q.m.veh, '| build he', q.b.he, 'veh', q.b.veh, '|', q.b.ev.slice(0, 2).join('; '), '|', q.b.on.slice(0, 1).join())); }
  const cell = v => String(v || '').replace(/\|/g, '/').replace(/\n/g, ' '), row = k => { const q = R[k], f = v => (v ? `${cell(v.r)} | ${v.s}` : '- | -'); return `| ${k} | ${f(q.main)} | ${f(q.build)} | ${cell(q.build.title)}: ${cell(q.build.says).slice(0, 110)} (${q.build.at})${q.build.errs ? ' **' + cell(q.build.errs[0]).slice(0, 120) + '**' : ''}${q.build.after ? ' ' + q.build.after : ''} |`; };
  fs.writeFileSync(path.join(A.out, 'table.md'), Object.entries(T).map(([n, l]) => `## ${n}: ${l.length}\n\n` + (l.length ? '| job | main gives | s | build gives | s | on the build he says (where) |\n|---|---|---|---|---|---|\n' + l.map(row).join('\n') + '\n' : '')).join('\n'));
  console.log(Object.entries(T).map(([n, l]) => n + ' ' + l.length).join(', '), 'in', Math.round((Date.now() - t00) / 60000), 'min'); T.BLOCKER.forEach(k => console.log('BLOCKER', k, '| main', R[k].main.r, '| build', R[k].build.r, '|', R[k].build.says));
  await b.close(); srvs.forEach(s => s.close()); process.exit(T.BLOCKER.length ? 1 : 0);
})().catch(e => { console.error(String(e.stack || e).slice(0, 1200)); process.exit(3); });
