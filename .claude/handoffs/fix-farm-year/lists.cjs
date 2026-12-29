// How many supplies and hay lists a farm year brings, from a save: the game's own daily books day by day (no walking), each list answered the next day.
//   node lists.cjs <save.json> [days] [from day of the year]
const fs = require('fs'), path = require('path'), { loadReal } = require(path.join(process.cwd(), 'tests/north-real.js'));
const { run, ctx } = loadReal(); ctx.__b = JSON.parse(fs.readFileSync(process.argv[2])).kelo1_brain_v4; ctx.__n = Number(process.argv[3] || 365); ctx.queueMicrotask = () => {};
console.log(run(`(() => {
  Object.assign(state, JSON.parse(__b)); const F = farmState(), X = farm2State(); let d = Math.floor(X.lastDay); farmDayNow = () => d; savePersistentBrainState = () => {}; showToast = () => {}; renderAllUI = () => {}; farmDiary = () => {};
  state.requestsToUser = state.requestsToUser.filter(r => !r.farm); const out = [], use = { milk: 0, noBottle: 0 }, d0 = d;
  for (; d < d0 + __n; d++) {
    for (const r of state.requestsToUser.filter(q => q.farm)) if (!r.fulfilled) { out.push((d - 1) + ' ' + r.lines.map(l => l.key + ' x' + l.qty).join(', ')); r.fulfilled = true; r.lines.forEach(l => { l.sent = l.got = l.qty; F.stock[l.key] = farmStock(l.key) + l.qty * FARM_SUPPLIES[l.key].per; }); }
    farm2CatchUpFeed(d); farm2Day(d); farm2FeedWatch(d); X.herd.forEach(a => { if (a.sick) { a.sick = null; farmUse('vetkit', 0.15); } }); const w = farmDayInfo(d);
    if (X.tankL >= 120 || X.tankL > 20 && (X.tankDays || 0) >= 2) { const L = Math.min(X.tankL, Math.floor(farmStock('bottles')), 300); farmUse('bottles', Math.floor(L)); use.milk += L; use.noBottle += X.tankL - L; X.tankL = 0; X.tankDays = 0; if (farmStock('bottles') < 160) farm2SupplyOrder(['bottles'], 'x'); }
    const z = Math.min(Math.floor(X.flock.nestEggs / 12), Math.floor(farmStock('cartons'))); farmUse('cartons', z); X.flock.nestEggs = 0; if (farmStock('cartons') < 30) farm2SupplyOrder(['cartons'], 'x');
    const b = farm2FeedBudget(), dem = farm2CattleDemand(); if (b.hayShortKg > 0 && farm2HayKg() < dem.hay * 21) farm2OrderHay(Math.ceil(Math.min(b.hayShortKg, dem.hay * 60) / 450), 'x');
    if (farmStock('mineral') < dem.tmr * b.days * FARM_FEED.tmr.mineral && w.doy === 333) farm2SupplyOrder(['mineral'], 'x');
  }
  return 'from day ' + d0 + ', ' + __n + ' days: ' + out.length + ' lists\\n' + out.join('\\n') + '\\nmilk bottled ' + Math.round(use.milk) + ' L, without a bottle ' + Math.round(use.noBottle) + ' L; hens ' + X.flock.n + ', cattle ' + farm2Cattle().length + ', deaths ' + X.deaths.length; })()`));
process.exit(0);
