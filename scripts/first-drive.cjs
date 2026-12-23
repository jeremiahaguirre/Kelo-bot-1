// The first drive soon after the start: he is put beside a vehicle and drives off so many seconds after the showing; its longest frames, before he
// has moved and on the way, and how far the drive map was. Script work only, several built sites in turns.
//   node scripts/first-drive.cjs <name=siteDir>[,...] [rounds] [high|balanced|fast] [seconds after the showing]      VEHICLE=pickup (part of its name)   TO=72,-100   SAVE=file.json
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const SITES = process.argv[2].split(',').map(s => s.split('=')), ROUNDS = Number(process.argv[3] || 2), LEVEL = process.argv[4] || 'high', AT = Number(process.argv[5] || 20), E = process.env;
const text = fs.readFileSync(path.join(__dirname, 'start-windows.cjs'), 'utf8'), inPage = eval('(' + text.slice(text.indexOf('function inPage'), text.indexOf('const med =')) + ')');
(async () => {
  const srv = []; for (const s of SITES) srv.push(await serve(path.resolve(s[1])));
  for (let r = 0; r < ROUNDS; r++) for (let j = 0; j < SITES.length; j++) {
    const k = (j + r) % SITES.length, b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); let errors = 0; p.on('pageerror', () => errors++);
    await p.addInitScript(inPage, { level: LEVEL, save: E.SAVE ? JSON.parse(fs.readFileSync(E.SAVE, 'utf8')) : null, win: [[0, 1]], hold: true, plain: true });
    await p.goto(`http://127.0.0.1:${srv[k].address().port}/index.html`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.__w && window.__w.shown, null, { timeout: 60000, polling: 200 });
    const R = await p.evaluate(async ([at, name, to]) => {
      const S = window.__w, wait = ms => new Promise(q => setTimeout(q, ms)), since = () => performance.now() - S.shown; window.alert = () => {};
      let v = (state.vehicles || []).find(q => q.name.toLowerCase().includes(name)), told = '';
      if (!v) { v = registerVehicle(name === 'pickup' ? 'A pickup truck' : name); if (v) { v.fuel = 100; renderVehicles3D(); state.knownVehicles && state.knownVehicles.push && state.knownVehicles.push(v.name); } }
      if (!v) return { none: (state.vehicles || []).map(q => q.name).join('; ') };
      await wait(at * 1000 - since()); const map = typeof vsMap !== 'undefined' ? [vsMap.tiles.size, vsMap.round] : [];
      S.goal = null; const spot = boardingSpot(v); state.botPos = { x: spot.x, z: spot.z }; const t0 = since(), from = { x: v.x, z: v.z }; const m = S.held; let rode = 0;
      // (from now on the drive has him: the probe no longer holds him where he is)
      const keep = Object.getOwnPropertyDescriptor(state, 'targetPos'); S.drives = true;
      driveVehicle(v, { x: to[0], z: to[1] }, 'the first drive', {}).then(q => { told = String(q); }, e => { told = 'error ' + e.message; });
      while (since() < t0 + 20000 && !told) { await wait(50); if (state.riding && !rode) rode = since(); }
      const F = S.frames.filter(f => f[0] >= t0), top = l => l.map(f => f[1]).sort((a, b) => b - a).slice(0, 4).map(q => q.toFixed(0)).join(' ');
      return { map, rode: rode ? ((rode - t0) / 1000).toFixed(1) : 'never', top3s: top(F.filter(f => f[0] < t0 + 3000)), way: top(F.filter(f => f[0] >= t0 + 3000)), gone: Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z).toFixed(0), told };
    }, [AT, E.VEHICLE || 'pickup', (E.TO || '72,-100').split(',').map(Number)]);
    await b.close(); console.log(`${SITES[k][0]}: ` + (R.none !== undefined ? 'no such vehicle; there are: ' + R.none : `map ${R.map[0]} tiles, round ${R.map[1]}; in the seat after ${R.rode} s; longest frames, own work ms: first 3 s ${R.top3s}, after ${R.way}; ${R.gone} u gone ${R.told}; errors ${errors}`));
  }
  srv.forEach(s => s.close());
})().catch(e => { console.error(e); process.exit(1); });
