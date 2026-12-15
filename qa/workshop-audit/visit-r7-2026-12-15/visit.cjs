// Live proof: "Visit the Workshop" chooser, every option, stairs and lift in the north building, phone layout.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = process.env.KELO_ROOT, OUT = process.argv[2], PORT = 8937;
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };
server.listen(PORT, async () => {
  const b = await chromium.launch();
  const run = async (vp, tag, fn) => {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, ...(tag === 'phone' ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
    await p.waitForFunction(() => typeof shopVisitStart === 'function' && typeof wsGroup !== 'undefined' && keloGroup, null, { timeout: 180000 });
    await p.waitForTimeout(process.env.ONLY ? 60000 : 20000);
    await fn(p);
    log(`${tag}: page errors ${errs.length} ${JSON.stringify(errs.slice(0, 3))}`);
    await ctx.close();
  };
  const shot = (p, name) => p.screenshot({ path: path.join(OUT, name + '.png') });
  const state = p => p.evaluate(() => {
    const v = shopVisit, a = svAreaAt(v.x, v.z, svFloorY(v.floor) + 0.2);
    const items = svListItems().map(t => t.key);
    return { floor: v.floor, area: a && a.key, eyeY: +(camera.position.y - svFloorY(v.floor)).toFixed(2), free: svFree(v.x, v.z, v.floor), x: +v.x.toFixed(2), z: +v.z.toFixed(2), yaw: +v.yaw.toFixed(2), items: items.length, list: items.slice(0, 12).join(','), hud: document.getElementById('svAreaName').textContent,
      btns: [...document.querySelectorAll('#svHud [data-sv-area]')].filter(b => !b.classList.contains('hidden')).map(b => b.getAttribute('data-sv-area') + (b.classList.contains('sv-on') ? '*' : '')).join(' ') };
  });
  await run({ width: 1280, height: 720 }, 'desktop', async p => {
    await p.evaluate(() => { state.roofCutaway = state.roofCutaway; shopVisitOpenChooser(); });
    await p.waitForTimeout(800);
    const notes = await p.evaluate(() => [...document.querySelectorAll('#svChooser .sv-choice')].map(b => b.getAttribute('data-sv-area') + ': ' + b.querySelector('.sv-choice-note').textContent));
    log('chooser notes:\n  ' + notes.join('\n  '));
    await shot(p, '00-chooser-open');
    const keys = await p.evaluate(() => SV_AREAS.map(a => a.key));
    let i = 1;
    for (const k of (process.env.ONLY ? [] : keys)) {
      await p.evaluate(k => { if (shopVisit.on) shopVisitExit(false); shopVisitOpenChooser(); document.querySelector(`#svChooser [data-sv-area="${k}"]`).click(); }, k);
      const eyes = [];
      for (let t = 0; t < 3; t++) { await p.waitForTimeout(1500); eyes.push(await p.evaluate(() => +(camera.position.y - svFloorY(shopVisit.floor)).toFixed(2))); }
      const fps = await p.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(+(n / 2).toFixed(1)); }; requestAnimationFrame(f); }));
      const s = await state(p); s.eyes = eyes.join('/'); s.fps = fps;
      log(`option ${k}: ${JSON.stringify(s)}`);
      await shot(p, String(i++).padStart(2, '0') + '-' + k);
    }
    // north building: stair up from floor 1 by walking onto the up flight, and down from floor 2
    // hold W toward the target until within 0.3, the floor changes, or 40 s (slow frames: by arrival, not time)
    const walkTo = async (tx, tz) => {
      const f0 = await p.evaluate(() => shopVisit.floor);
      for (let k = 0; k < 160; k++) {
        const r = await p.evaluate(([tx, tz, f0]) => { const v = shopVisit; if (v.floor !== f0 || v.trans) { exploreCam.keys.KeyW = false; return 'floor'; } const d = Math.hypot(tx - v.x, tz - v.z); if (d < 0.3) { exploreCam.keys.KeyW = false; return 'there'; } v.yaw = Math.atan2(tx - v.x, tz - v.z); exploreCam.keys.KeyW = true; return d.toFixed(2); }, [tx, tz, f0]);
        if (r === 'floor' || r === 'there') return r;
        await p.waitForTimeout(250);
      }
      await p.evaluate(() => { exploreCam.keys.KeyW = false; });
      return 'timeout';
    };
    await p.evaluate(() => shopVisitStart('n1'));
    await p.waitForTimeout(3000);
    const G = await p.evaluate(() => { const B = NORTH_BUILDING, G = northStairGeom(); return { dx: B.x + G.door.x, dz: B.z + G.door.z, ux: B.x + G.westX, uz: B.z + G.landZ + 0.3, wx: B.x + G.eastX, lx: B.x + B.lift.x + B.lift.w / 2 + 1.3, lz: B.z + B.lift.z }; });
    await p.evaluate(G => svTravel({ floor: 11, x: G.dx, z: G.dz, yaw: -Math.PI / 2 }, 600), G);
    await p.waitForTimeout(1500);
    await walkTo(G.ux + 2.2, G.uz + 0.3, 1500);
    log('dyn on N1 landing: ' + JSON.stringify(await p.evaluate(() => shopVisit.dyn.slice(0, shopVisit.dynN))) + ' at ' + JSON.stringify(await state(p)));
    await walkTo(G.ux, G.uz, 2500);
    await p.waitForTimeout(2500);
    log('stair up from N1: ' + JSON.stringify(await state(p)));
    await shot(p, '20-stair-up-arrived-n2');
    await p.evaluate(G => svTravel({ floor: 12, x: G.dx, z: G.dz, yaw: -Math.PI / 2 }, 600), G);
    await p.waitForTimeout(1500);
    await walkTo(G.wx, G.uz, 2500);
    await p.waitForTimeout(2500);
    log('stair down from N2: ' + JSON.stringify(await state(p)));
    // the lift: walk onto its landing on floor 1, the panel shows, ride to floor 4
    await p.evaluate(G => svTravel({ floor: 11, x: G.lx + 2, z: G.lz, yaw: -Math.PI / 2 }, 600), G);
    await p.waitForTimeout(1500);
    await walkTo(G.lx, G.lz, 1200);
    await p.waitForTimeout(600);
    const panel = await p.evaluate(() => ({ shown: !document.getElementById('svLift').classList.contains('hidden'), text: document.getElementById('svLift').textContent.replace(/\s+/g, ' ').trim() }));
    log('lift panel on N1 landing: ' + JSON.stringify(panel));
    await shot(p, '21-freight-lift-panel');
    await p.evaluate(() => document.querySelector('#svLift [data-sv-floor="14"]')?.click());
    await p.waitForTimeout(3500);
    log('lift ride to 4: ' + JSON.stringify(await state(p)));
    // the freight lift's card
    await p.evaluate(() => svPin(svTargets().find(t => t.key === 'nlift')));
    await p.waitForTimeout(800);
    log('freight lift card: ' + (await p.evaluate(() => document.getElementById('svCard').textContent.replace(/\s+/g, ' ').trim())));
    // a machine card on floor 4 through the list
    await p.evaluate(() => { svPin(null); svToggleList(true); });
    await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelector('#svListItems [data-sv-go="laguna"]')?.click());
    await p.waitForTimeout(3500);
    log('go to Laguna: ' + JSON.stringify(await state(p)) + ' card: ' + (await p.evaluate(() => document.getElementById('svCard').textContent.replace(/\s+/g, ' ').trim().slice(0, 160))));
    await shot(p, '22-n4-machines-list-laguna');
    // Workshop floor 3 down the stair (the landing was fenced off before)
    await p.evaluate(() => { svToggleList(false); svPin(null); shopVisitStart('f3'); });
    await p.waitForTimeout(3000);
    const S = await p.evaluate(() => ({ x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z }));
    await p.evaluate(S => svTravel({ floor: 3, x: S.x - 5.2, z: S.z + 6.9, yaw: -Math.PI / 2 }, 600), S);
    await p.waitForTimeout(1500);
    await walkTo(S.x - 6.55, S.z + 6.95, 1500);
    log('on the floor-3 landing: ' + JSON.stringify(await state(p)));
    await walkTo(S.x - 6.55, S.z + 6.0, 1500);
    await p.waitForTimeout(2500);
    log('Workshop floor 3 stair down: ' + JSON.stringify(await state(p)));
    await p.evaluate(() => shopVisitExit(true));
  });
  if (!process.env.ONLY) await run({ width: 390, height: 844 }, 'phone', async p => {
    await p.evaluate(() => shopVisitOpenChooser());
    await p.waitForTimeout(800);
    const m = await p.evaluate(() => { const el = document.getElementById('svChooser'), r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, scrollH: el.scrollHeight, vh: innerHeight, left: r.left, right: r.right, vw: innerWidth }; });
    log('phone chooser: ' + JSON.stringify(m));
    await shot(p, '30-phone-chooser');
    await p.evaluate(() => document.querySelector('#svChooser [data-sv-area="n4"]').click());
    await p.waitForTimeout(4500);
    const hud = await p.evaluate(() => { const r = document.querySelector('#svHud .sv-bar').getBoundingClientRect(); return { w: r.width, h: r.height, right: r.right, vw: innerWidth, doc: document.documentElement.scrollWidth }; });
    log('phone HUD in N4: ' + JSON.stringify(hud) + ' ' + JSON.stringify(await state(p)));
    await shot(p, '31-phone-n4-hud');
  });
  await b.close(); server.close();
});
