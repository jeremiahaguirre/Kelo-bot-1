// A save made on one build loads on another: node scripts/live-old-save.cjs <oldSiteDir> <newSiteDir>
// FARM=whole|half: the save has a farm, all built, or its land done, some buildings standing, one half up, one planned, and a sown field: what it holds is compared too.
// QUARRY=1: the save has an opened quarry (stage 5, three benches, a shift under way, digger, tipper, crusher and screen there); its record, where its machines stand and whether each stands clear is compared.
// Plays the old build a little with progress in it, saves, copies all of localStorage into the new build's page and
// compares the saved state after loading. IN_LA=1: the save is made while he is in LA. NO_LA=1: one without the LA expansion. HTTP cache off (the server sends no-store), GL draws skipped.
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./perf-lib.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d))));
  const browser = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage();
    page.on('pageerror', e => errs.push(String(e.message)));
    await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
    await page.addInitScript(s => {
      if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
    }, store || null);
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 20, null, { timeout: 120000 });
    await page.waitForTimeout(12000);
    return page;
  };
  const facts = p => p.evaluate(() => ({ wallet: state.wallet && (state.wallet.balance ?? state.wallet), la: typeof laUnlocked === 'function' ? laUnlocked() : null, projects: (state.projects || []).length, vehicles: (state.vehicles || []).map(v => v.id || v.type).sort().join(), edits: (state.worldEdits || []).length, memories: (state.memories || state.diary || []).length, keys: Object.keys(state).length }));
  const p1 = await open(a);
  await p1.evaluate(noLa => { if (!noLa) state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } }; (state.worldEdits = state.worldEdits || []).push({ id: 'old-save-plant', type: 'plant', x: 20, z: 2 }); savePersistentBrainStateNow(); }, Boolean(process.env.NO_LA));
  // SHORE=1: boats, a trailer and a land fill saved where the lake was before the shore moved out (js/sitedata.js southShore)
  const lie = p => p.evaluate(() => ({ things: state.vehicles.map(v => { const w = vehicleTypeFor(v.name).mode === 'water', y = getAnalyticalGroundHeight(v.x, v.z); return `${v.name} ${v.x.toFixed(1)},${v.z.toFixed(1)} ${w ? (y < WATER_LEVEL - 0.3 ? 'afloat' : 'AGROUND') : (y > WATER_LEVEL ? 'dry' : 'IN THE LAKE')}`; }), fill: (f => f && [f.x, f.z, f.volume, f.done])(activeLandFill()), fills: state.landFills.length, he: [state.botPos.x, state.botPos.z].map(v => +v.toFixed(1)) }));
  if (process.env.SHORE) {
    await p1.evaluate(() => { decideNextAction = async () => {}; const put = (n, x, z) => { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); v.x = x; v.z = z; }; put('Rowboat', 2.2, 13.2); put('Cedar canoe', 30, 21); put('Kayak', 14, 20); put('Boat trailer', 46.5, 10.8);
      state.landFills.push({ id: 'fill-old', x: 24, z: 10.6, r: 3, volume: 6, done: false, startedAt: Date.now(), why: 'old' }); savePersistentBrainStateNow(); });
    console.log('shore, old', JSON.stringify(await lie(p1)));
  }
  if (process.env.IN_LA) {
    const at = await p1.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await ensureLaLoaded(); for (let i = 0; i < 960 && !laTripTeleport(); i++) await wait(250); await wait(5000); savePersistentBrainStateNow(); return laTrip.phase; });
    console.log('saved while', at); if (at !== 'la') process.exit(1);
  }
  // (what a farm's save holds: its land, buildings, fields, tools, stock and machines)
  const farm = p => p.evaluate(() => { const F = state.farm; if (!F) return null; return JSON.stringify({ site: F.site && F.site.id, land: F.land, buildings: Object.fromEntries(Object.entries(F.buildings || {}).map(([k, b]) => [k, b.stage + ' ' + (+b.prog || 0).toFixed(2)])), fields: (F.fields || []).map(f => [f.id, f.soil, f.crop && (f.crop.type || f.crop.key || f.crop)]), owned: F.owned, stock: Object.fromEntries(Object.entries(F.stock || {}).map(([k, n]) => [k, Math.round(n)])), hay: F.mixed && F.mixed.hay && { round: F.mixed.hay.round, square: F.mixed.hay.square }, machines: state.vehicles.filter(v => /^(farm|combine|graintruck)/.test(v.kind)).map(v => [v.kind, Math.round(v.x), Math.round(v.z)]) }); });
  if (process.env.FARM) {
    const L = require('./all-jobs-list.cjs');
    await p1.evaluate('window.__prepare = ' + L.prepare.toString() + '; 0');
    await p1.evaluate(async half => { const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await __prepare('farm', wait, (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; }, {});
      if (half) { const F = farmState(), K = Object.keys(F.buildings); K.forEach((k, i) => { F.buildings[k] = i < K.length / 2 ? { stage: 'done', prog: 1 } : i === Math.ceil(K.length / 2) ? { stage: 'frame', prog: 0.4 } : { stage: 'planned', prog: 0 }; }); farmInit3D(); }
      await wait(2000); savePersistentBrainStateNow(); }, process.env.FARM === 'half');
  }
  const quarry = p => p.evaluate(() => { const Q = quarryState(), K = v => (typeof vsPoseHits === 'function' && vehicleMeshes[v.id] ? String(vsPoseHits(v, v.x, v.z, v.rotY || 0, drvSize(v, vehicleMeshes[v.id]), 0, vsKnown(v)) || 'clear') : 'not asked');
    const at = state.vehicles.filter(v => v.x < -120 && v.z < -150); return JSON.stringify({ record: Q, ground: [[-212, -212], [-225, -225], [-240, -240], [-180, -230]].map(q => +getAnalyticalGroundHeight(...q).toFixed(1)), machines: at.map(v => [v.kind || v.name, Math.round(v.x), Math.round(v.z)]), hits: at.map(v => (v.kind || v.name) + ' ' + K(v)) }); });
  if (process.env.QUARRY) {
    const L = require('./all-jobs-list.cjs');
    await p1.evaluate('window.__prepare = ' + L.prepare.toString() + '; 0');
    await p1.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; await __prepare('quarry', wait, (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; }, {});
      const put = (re, x, z) => { const v = state.vehicles.find(q => re.test(q.name)); if (v) Object.assign(v, { x, z }); }; put(/excavator/i, -168, -238); put(/dump truck/i, -158, -226); renderVehicles3D(); await wait(2000); savePersistentBrainStateNow(); });
  }
  const quarry1 = process.env.QUARRY ? await quarry(p1) : null;
  const farm1 = process.env.FARM ? await farm(p1) : null;
  const f1 = await facts(p1), store = await p1.evaluate(() => ({ ...localStorage }));
  console.log('old', JSON.stringify(f1), 'keys saved', Object.keys(store).length, 'fresh-start stamp', Boolean(store.kelo1_fresh_start_2026_12_14));
  const p2 = await open(b, store), f2 = await facts(p2);
  const kept = await p2.evaluate(() => (state.worldEdits || []).some(e => e.id === 'old-save-plant'));
  console.log('new', JSON.stringify(f2), 'trip', await p2.evaluate(() => (typeof laTrip === 'undefined' ? 'LA not loaded' : laTrip.phase)), 'body', await p2.evaluate(() => [state.botPos.x, state.botPos.z].map(Math.round).join('/')), 'planted edit kept', kept); console.log('page errors', errs.length, errs.slice(0, 3).join(' | '));
  // (LATER=90: what he does for so many seconds after)
  for (let t = 0; t < (+process.env.LATER || 0); t += 10) { await p2.waitForTimeout(10000); console.log('later', t + 10, await p2.evaluate(() => [typeof laTrip === 'undefined' ? '' : laTrip.phase, state.botPos.x.toFixed(0), state.botPos.z.toFixed(0), state.moodTitle, (state.speechBubble || '').slice(0, 90)].join(' | '))); }
  // (THEN='farm2FeedCattle()': that, in the new build after loading, for at most 20 s, before the farm is compared)
  if (process.env.THEN) console.log('then', process.env.THEN, await p2.evaluate(async js => { const r = (0, eval)(js); return String(await Promise.race([r, new Promise(q => setTimeout(() => q('still at it'), 20000))])); }, process.env.THEN));
  let farmSame = true;
  if (process.env.FARM) { const farm2 = await farm(p2), A = JSON.parse(farm1), B = JSON.parse(farm2 || '{}'), moved = [A, B].map(q => [(q.stock || {}).hay_bought || 0, (q.hay || {}).round || 0]);
    // (the bales he bought go on the stack as soon as he looks for feed, js/farmlife.js farm2StackBought: counted together. Counted apart, the save "differed" once in five loads)
    for (const q of [A, B]) if (q.hay && q.stock) { q.hay.round = Math.round((q.hay.round + (q.stock.hay_bought || 0)) * 10) / 10; delete q.stock.hay_bought; }
    const each = k => (A[k] && B[k] && typeof A[k] === 'object' && !Array.isArray(A[k]) ? [...new Set([...Object.keys(A[k]), ...Object.keys(B[k])])].filter(n => JSON.stringify(A[k][n]) !== JSON.stringify(B[k][n])).map(n => `${n} ${JSON.stringify(A[k][n])} -> ${JSON.stringify(B[k][n])}`).join(', ') : JSON.stringify(A[k]).slice(0, 300) + ' -> ' + JSON.stringify(B[k]).slice(0, 300)); if (String(moved[0]) !== String(moved[1])) console.log('hay, bought and on the stack:', moved[0].join(' + '), '->', moved[1].join(' + '));
    const off = Object.keys(A).filter(k => JSON.stringify(A[k]) !== JSON.stringify(B[k])); farmSame = !off.length; console.log('farm', Object.keys(A.buildings).length, 'buildings', Object.values(A.buildings).join(', ').slice(0, 200), '| differs:', off.map(k => k + ' ' + each(k)).join(' ; ') || 'nothing', '| drawn', await p2.evaluate(() => { let n = 0; scene.traverse(o => { if (/^farmBuilding:/.test(o.name)) n++; }); return n; })); }
  if (process.env.QUARRY) { const q2 = await quarry(p2); console.log('quarry, old', quarry1, '\nquarry, new', q2); const A = JSON.parse(quarry1), B = JSON.parse(q2); for (const k in A.record) if (JSON.stringify(A.record[k]) !== JSON.stringify(B.record[k])) { farmSame = false; console.log('quarry differs:', k); } }
  if (process.env.SHORE) console.log('shore, new', JSON.stringify(await lie(p2)));
  await browser.close(); a.close(); b.close();
  process.exit(errs.length || !farmSame || !kept || f1.la !== f2.la || f1.vehicles !== f2.vehicles ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
