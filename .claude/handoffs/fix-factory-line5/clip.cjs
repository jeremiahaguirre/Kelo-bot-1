// Plays the built game as Jeremiah sees it and makes contact sheets of it, to be looked at before every update:
//   npm run build:site && node scripts/play-check.cjs --out <dir> [--site _site] [--game 600] [--every 6] [--size 640x400] [--level fast|balanced|high]
//     [--hour 8] [--day 200] [--mode follow|explore|eyes] [--seed 7] [--save save.json] [--keep save.json] [--do "<js>"] [--part <name>] [--from s --to s] [--big] [--ui] [--cam ...]
// The game runs by itself on a clock of its own (scripts/solid-check.cjs), so the same call plays the same again: a find is seen from close by with
// the same call and --from 312 --to 330 --every 0.5 (pictures only there). --game: seconds of the game's clock (a world day is 12 hours of it).
// --do: what a player would ask for, run once he is free (his own decisions are off until it ends, then on again); it may use wait(ms) and put(x, z).
// --part: a part of scripts/solid-check.cjs (solid-parts*.cjs: shop1mix, north12, jobs1, boattrip, farmspring, latown1...) seen by the game's own camera.
// --save / --keep: all of localStorage from / to a file (so a save from main plays on here). --big: every picture as a file of its own too.
// --cam x,y,z: to look closer, from there off him; --cam x,y,z,tx,ty,tz: from a fixed place (the game's own camera goes on underneath).
// --ui: with the cards and buttons over the picture (else only the world is shown: on a small picture they hide him).
// Writes sheet-01.jpg... (each picture with its second, hour, place and what his card says) and log.txt: per picture and every jump of his body (over
// 0.3 u in a frame and twice the frame before), standing still over 40 s, page errors. LOOK AT EVERY SHEET: the log finds only what it was told to look for.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const { serve } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
const A = { site: '_site', game: '600', every: '6', size: '640x400', level: 'balanced', seed: '7', from: '0' };
for (let i = 2; i < process.argv.length; i++) { const k = process.argv[i].slice(2), v = process.argv[i + 1]; if (v === undefined || v.startsWith('--')) A[k] = true; else { A[k] = v; i++; } }
if (A.do && A.do !== true && fs.existsSync(A.do)) A.do = fs.readFileSync(A.do, 'utf8');   // (--do may also name a file)
if (!A.out) { console.error('--out <dir> is missing'); process.exit(2); }
(async () => {
  const [W, H] = A.size.split('x').map(Number), srv = await serve(path.resolve(A.site)), base = `http://127.0.0.1:${srv.address().port}`, t0 = Date.now();
  fs.mkdirSync(A.out, { recursive: true });
  const b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block', hasTouch: W < 500 })).newPage();
  const log = [], say = s => { log.push(s); fs.appendFileSync(path.join(A.out, 'log.txt'), s + '\n'); };
  fs.writeFileSync(path.join(A.out, 'log.txt'), process.argv.slice(2).join(' ') + '\n');
  page.on('pageerror', e => say('PAGE ERROR ' + String(e.stack || e).slice(0, 400)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +A.seed);
  await page.addInitScript(({ level, store }) => {
    if (store) for (const k in store) localStorage.setItem(k, store[k]);
    localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_fps_cap', '0');
  }, { level: A.level, store: A.save ? JSON.parse(fs.readFileSync(A.save)) : null });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  const part = A.part ? require('../../../scripts/solid-parts.cjs')[A.part] || require('../../../scripts/solid-parts-out.cjs')[A.part] || require('../../../scripts/solid-parts-lifts.cjs')[A.part] : null;
  if (A.part && !part) throw new Error('no part ' + A.part); if (part) { A.do = 'part'; await page.evaluate('window.__play = ' + part.play.toString() + '; 0'); }
  else if (A.do) await page.evaluate('window.__act = async (wait, put) => {' + A.do + '\n}; 0');
  await page.evaluate(async ({ hour, day, mode, act, arg, cam }) => {
    const C = window.__clock; window.alert = () => {}; window.__notes = []; window.__ms = [0, 0, 0]; window.__pic = false;
    // Only the pictures are drawn. The light of the sky is a picture of its own (PMREM) and is always made: without it every shade was black.
    // Shaders are got ready on the first draw, not ahead of it.
    const RW = renderWorld; renderWorld = () => {
      if (!window.__pic) { renderer.info.render.frame++; return; } if (!cam) return RW();
      const p = camera.position.clone(), r = camera.quaternion.clone(), q = cam.length > 3 ? { x: 0, y: 0, z: 0 } : keloGroup.position, t = cam.length > 3 ? cam.slice(3) : [0, 1, 0];
      camera.position.set(q.x + cam[0], q.y + cam[1], q.z + cam[2]); camera.lookAt(q.x + t[0], q.y + t[1], q.z + t[2]); camera.updateMatrixWorld(true); RW(); camera.position.copy(p); camera.quaternion.copy(r); camera.updateMatrixWorld(true);
    };
    shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true;
    await C.idle();
    const free = decideNextAction, tick = runAutonomousLifeTick; window.__free0 = free; window.__tick0 = tick; if (act) { decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; }
    // (the season from the first frame on, or the snow would still be melting in the pictures)
    if (day) ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + +day - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR;
    while (C.now < 60000) await C.go(50);
    const cal = ensureCalendar(); if (hour) cal.epoch -= ((+hour - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    if (mode) { state.cameraMode = mode; state.followCam = mode === 'follow'; updateCameraButtonsUI(); }
    if (act) {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
      (async () => { for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200); let r; if (act === 'part') {
          // (as scripts/solid-check.cjs plays it: marked as at work between the steps, the mark off while a routine of the game's own runs)
          let held = true; const hold = setInterval(() => { if (held) { state.isPracticing = true; _busyStuckSince = 0; } }, 33), said = [];
          const free = async () => { state.isBusy = false; for (let i = 0; i < 600; i++) { const m = state.isPracticing; state.isPracticing = false; const f = keloIsFree(); state.isPracticing = m; if (f) return; await wait(200); } };
          const own = async f => { await free(); held = false; state.isPracticing = false; try { return await f(); } finally { for (let i = 0; i < 300 && state.isPracticing; i++) await wait(33); held = state.isPracticing = true; } };
          const step = async (what, f, max) => { window.__step = what; let e; try { e = await Promise.race([f(), wait(max).then(() => 'time up')]); } catch (x) { e = 'error ' + (x && x.message); } window.__notes.push('STEP ' + what + ': ' + (typeof e === 'object' ? JSON.stringify(e) : e)); return e; };
          try { const S = window.__solid = new Proxy({ step: '' }, { get: (o, k) => (k in o || typeof k === 'symbol' || k === 'then' ? o[k] : () => {}) }); await window.__play({ wait, free, step, own, arg, S }); r = 'the part is over'; } catch (e) { r = 'error ' + (e && e.stack); } clearInterval(hold); held = state.isPracticing = false; window.__over = true;
        } else try { r = await window.__act(wait, put); } catch (e) { r = 'error ' + (e && e.stack); }
        window.__did = String(typeof r === 'object' ? JSON.stringify(r) : r).slice(0, 300); decideNextAction = free; runAutonomousLifeTick = tick; })();
    }
    window.__from = C.now; window.__last = null; window.__still = 0;
  }, { hour: A.hour, day: A.day, mode: A.mode, act: A.do, arg: part && part.arg || {}, cam: A.cam ? A.cam.split(',').map(Number) : null });
  if (!A.ui) await page.addStyleTag({ content: 'body *{visibility:hidden!important} canvas.the-game{visibility:visible!important}' });
  await page.evaluate(() => { renderer.domElement.classList.add('the-game'); });
  const SCENES = JSON.parse(fs.readFileSync(A.scenes, 'utf8'));
  const booted = Date.now(), end = Math.min(+A.game, A.to ? +A.to : 1e9), pics = []; let next = +A.from, sheet = 0;
  const flush = () => {
    if (!pics.length) return; const cols = W > H ? 4 : 7, w = Math.floor(1600 / cols) - 4, f = path.join(A.out, `sheet-${String(++sheet).padStart(2, '0')}.jpg`);
    const arg = []; for (const p of pics) arg.push('(', p.file, '-gravity', 'north', '-resize', w + 'x', '-background', 'white', '-gravity', 'north', '-font', 'DejaVu-Sans', '-pointsize', '12', '-size', w + 'x30', 'caption:' + p.text.replace(/[\\%@]/g, ' '), '-append', ')');
    execFileSync('montage', ['-', '-tile', cols + 'x', '-geometry', '+2+2', '-quality', '82', f], { input: execFileSync('convert', [...arg, 'miff:-'], { maxBuffer: 1 << 28 }) }); if (!A.big) pics.forEach(p => fs.unlinkSync(p.file)); pics.length = 0; console.log(f);
  };
  for (let n = 0; ;) {
    const r = await page.evaluate(async ({ to, SC }) => {
      const C = window.__clock, notes = [], sec = () => ((C.now - window.__from) / 1000), r0 = C.real();
      const X = window.__sc = window.__sc || { i: 0, at: null };
      const on = () => { const q = SC[X.i]; if (!q) { window.__over = true; return true; } const t = String(window.__cue || state.moodTitle || '').replace(/^\[Step[^\]]*\] /, ''); if (X.at === null) { if (new RegExp(q[0]).test(t)) X.at = sec() + q[1]; return false; } if (sec() >= X.at + q[2]) { X.i++; X.at = null; return on(); } return sec() >= X.at; };
      while (!(on() && sec() >= to) && C.real() - r0 < 20000) {
        await C.go(1000 / 30); const q = keloGroup.position, l = window.__last;
        if (l) { const d = Math.hypot(q.x - l.x, q.z - l.z), dy = Math.abs(q.y - l.y); if ((d > 0.3 && d > 2 * (l.d || 0) + 0.15) || dy > 0.4) notes.push(`${sec().toFixed(1)} JUMP ${d.toFixed(2)} flat ${dy.toFixed(2)} high, from ${l.x.toFixed(1)},${l.z.toFixed(1)} to ${q.x.toFixed(1)},${q.z.toFixed(1)} riding ${state.riding ? state.riding.name || 1 : '-'} | ${state.moodTitle}`);
          if (d > 0.003) { if (window.__still > 40) notes.push(`${sec().toFixed(1)} STOOD ${window.__still.toFixed(0)} s at ${q.x.toFixed(1)},${q.z.toFixed(1)} | ${state.moodTitle}`); window.__still = 0; } else window.__still += 1 / 30; }
        window.__last = { x: q.x, y: q.y, z: q.z, d: l ? Math.hypot(q.x - l.x, q.z - l.z) : 0 };
        while (window.__notes.length) notes.push(sec().toFixed(1) + ' ' + window.__notes.shift().slice(0, 300));
        if (window.__did) { notes.push(`${sec().toFixed(1)} DONE ${window.__did}`); window.__did = ''; }
      }
      window.__ms[0] += C.real() - r0; if (!on() || sec() < to) return { notes, more: true }; const r1 = C.real();
      window.__pic = true; if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; await C.go(1000 / 30); window.__pic = false; window.__ms[1] += C.real() - r1; window.__ms[2]++;
      const w = worldNow(), q = keloGroup.position; window.__last = { x: q.x, y: q.y, z: q.z, d: window.__last ? Math.max(window.__last.d, Math.hypot(q.x - window.__last.x, q.z - window.__last.z)) : 0 };
      return { notes, over: Boolean(window.__over), t: sec(), scene: X.i, text: `#${X.i} ${sec().toFixed(1)}s ${Math.floor(w.hour)}:${String(Math.floor(w.hour % 1 * 60)).padStart(2, '0')} ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}${state.riding ? ' [' + (state.riding.name || 'ride') + ']' : ''} ${String(state.moodTitle || '')}` };
    }, { to: next, SC: SCENES });
    r.notes.forEach(say); if (r.more) continue;
    const file = path.join(A.out, `p-${String(++n).padStart(4, '0')}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 88 }); say(r.text); pics.push({ file, text: r.text });
    if (pics.length >= (W > H ? 16 : 14)) flush();
    next = r.t + +A.every - 0.034; if (next > end || r.over) break;
  }
  flush(); if (A.keep) fs.writeFileSync(A.keep, JSON.stringify(await page.evaluate(() => { savePersistentBrainStateNow(); return { ...localStorage }; })));
  console.log(`${end - +A.from} s of the game's clock watched; loading ${Math.round((booted - t0) / 1000)} s, playing ${Math.round((Date.now() - booted) / 1000)} s; ${log.filter(l => /JUMP/.test(l)).length} jumps, ${log.filter(l => /STOOD/.test(l)).length} long stands, ${log.filter(l => /PAGE ERROR/.test(l)).length} page errors`);
  console.log('real ms: game', ...(await page.evaluate(() => window.__ms.map(Math.round))).map((v, i) => ['', 'pictures ', 'n '][i] + v));
  await b.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
