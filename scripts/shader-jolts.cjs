// What the graphics side is given to do second by second over a long play (BUG-646): shader programs linked, the time the page waits for them, uniform calls,
// pictures and shapes sent, and the processor time of the browser's graphics process (Linux /proc; the draws themselves are left out, so what is left there is
// shaders, uploads and the calls' own cost). Real time, his own way through a list of places.
//   node scripts/shader-jolts.cjs <site> [balanced|fast|high] [minutes=10] [out.json] [plan=long|still]
// long: winter day in the valley, into five buildings, night, more snow, LA there and home. still: he stands where he is.
const fs = require('fs'), path = require('path'), { serve, levelOf } = require('./perf-lib.cjs'), { chromium } = require('playwright'), { execSync } = require('child_process');
const [SITE = '_site', LEVEL = 'balanced', MIN = '10', OUT = '', PLAN = 'long'] = process.argv.slice(2); levelOf(LEVEL);
const { prepare } = require('./all-jobs-list.cjs');
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 640, height: 400 }, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e))); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(level => {
    localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_perf_level', 'high');
    const pr = WebGL2RenderingContext.prototype, J = window.__J = { sec: [], now: null }, blank = t => ({ t, link: 0, shader: 0, waitMs: 0, uni: 0, tex: 0, texMs: 0, buf: 0, bufKB: 0, frames: 0, worst: 0, draws: 0 }), S = () => { const t = Math.floor(performance.now() / 1000); if (!J.now || J.now.t !== t) J.sec.push(J.now = blank(t)); return J.now; };
    J.tick = S; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => { S().draws++; };
    const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[m] = () => { S().draws++; }; return x; };
    const wrap = (m, f) => { const o = pr[m]; if (o) pr[m] = function (...a) { const t = performance.now(), r = o.apply(this, a); f(S(), performance.now() - t, a); return r; }; };
    wrap('linkProgram', (s, ms) => { s.link++; s.waitMs += ms; }); wrap('compileShader', (s, ms) => { s.shader++; s.waitMs += ms; });
    for (const m of ['getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation']) wrap(m, (s, ms) => { s.waitMs += ms; });
    for (const m of Object.getOwnPropertyNames(pr)) if (/^uniform(\d|Matrix)/.test(m)) { const o = pr[m]; pr[m] = function () { S().uni++; return o.apply(this, arguments); }; }
    for (const m of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'generateMipmap', 'compressedTexImage2D']) wrap(m, (s, ms) => { s.tex++; s.texMs += ms; });
    // (who sends most: the game's own functions on the way there, above 256 kB a call; and the names of programs linked)
    const big = J.big = {}, who = kb => { if (kb < 256) return; Error.stackTraceLimit = 40; const w = (new Error().stack.match(/at (?:async )?([\w$.]+) \([^)]*kelo[^)]*\)/g) || []).map(q => q.replace(/^at (?:async )?/, '').replace(/ \(.*/, '')).slice(0, 4).join(' < ') || 'three'; const k = Math.floor(performance.now() / 1000) + ' ' + w; big[k] = (big[k] || 0) + kb / 1024; };
    // (the length sent is the fifth of bufferSubData, in elements; without it the whole array goes)
    const kbOf = (v, n) => (v ? (n ? n * (v.BYTES_PER_ELEMENT || 1) : v.byteLength || +v || 0) : 0) / 1024;
    wrap('bufferData', (s, ms, a) => { const k = kbOf(a[1], a[4]); s.buf++; s.bufKB += k; who(k); }); wrap('bufferSubData', (s, ms, a) => { const k = kbOf(a[2], a[4]); s.buf++; s.bufKB += k; who(k); });
    const names = J.names = [], src = pr.shaderSource; pr.shaderSource = function (o, t) { const m = /#define SHADER_NAME (\S+)/.exec(t); if (m && /gl_Position/.test(t)) names.push([+(performance.now() / 1000).toFixed(1), m[1]]); return src.call(this, o, t); };
    let l = 0; const f = n => { const s = S(); s.frames++; if (l) s.worst = Math.max(s.worst, n - l); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
  }, LEVEL);
  // (the browser's graphics process: its processor time so far, in ms)
  const gpuPid = () => { try { return execSync(`pgrep -P ${kids(process.pid).join(',')} -f -- --type=gpu-process | head -1`).toString().trim(); } catch (e) { return ''; } };
  const kids = p => { const out = [p]; for (let i = 0; i < out.length; i++) try { execSync(`pgrep -P ${out[i]}`).toString().split('\n').filter(Boolean).forEach(q => out.push(+q)); } catch (e) {} return out; };
  await page.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 });
  const pid = gpuPid(), cpu = () => { try { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; } catch (e) { return NaN; } };
  const load = []; let was = cpu(), at = Date.now(); const sampler = setInterval(async () => { const c = cpu(), n = Date.now(), v = (c - was) / (n - at) * 100; was = c; at = n; try { load.push([await page.evaluate(() => performance.now() / 1000), +v.toFixed(0)]); } catch (e) {} }, 1000);
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5, null, { timeout: 120000 });
  await page.evaluate('window.__prepare = ' + prepare.toString() + '; 0');
  await page.evaluate(({ plan, minutes }) => {
    window.__marks = []; const mark = w => window.__marks.push([+(performance.now() / 1000).toFixed(1), w, renderer.info.programs.length]), wait = ms => new Promise(r => setTimeout(r, ms));
    const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    (async () => {
      state.cameraMode = 'follow'; state.followCam = true; mark('start'); await wait(20000); mark('20 s');
      if (plan === 'still') return;
      const prepare = window.__prepare; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const hour = h => { const c = ensureCalendar(); c.epoch -= ((h - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; }, idle = async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(200); };
      ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 15 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; hour(14); mark('things of his own'); await prepare('la', wait, put, {}); await wait(15000);
      const S = minutes * 60000 - 60000, part = S / 9, go = async (w, f) => { mark(w); const t = performance.now(); try { await Promise.race([f(), wait(part)]); } catch (e) { mark('ERR ' + String(e && e.message).slice(0, 80)); } await wait(Math.max(0, part - (performance.now() - t))); };
      const walk = (x, z) => { state.targetPos = { x, z }; };
      await go('round the town', async () => { await idle(); put(20, 20); for (const [x, z] of [[30, -5], [5, -8], [-25, 5], [11, 12]]) { walk(x, z); await wait(part / 5); } });
      await go('NetNode', async () => { await idle(); put(6, 8); await browseInternet('bridges'); });
      await go('Workshop: a machine job', async () => { await idle(); await runMachineJob('woodturning', {}); });
      await go('dusk and night', async () => { hour(16.4); put(20, 5); await wait(part * 0.4); hour(21); walk(-20, 5); await wait(part * 0.4); });
      await go('to LA', async () => { hour(17); await ensureLaLoaded(); laSetUnlocked(true, 'test'); for (let i = 0; i < 400 && !laTripTeleport(); i++) await wait(300); for (let i = 0; i < 400 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); mark('in LA'); });
      await go('LA, evening', async () => { hour(19); await wait(part); });
      await go('home', async () => { laTripReturn(); for (let i = 0; i < 400 && laTrip.phase !== 'home'; i++) await wait(200); mark('home ' + laTrip.phase); });
      await go('farm land and quarry', async () => { await idle(); hour(12); put(300, -24); await wait(part * 0.3); put(-200, -260); await wait(part * 0.3); });
      await go('standing at home', async () => { put(11, 12); });
    })();
  }, { plan: PLAN, minutes: +MIN });
  await new Promise(r => setTimeout(r, MIN * 60000)); clearInterval(sampler);
  const { sec, marks, programs, big, names } = await page.evaluate(() => ({ big: window.__J.big, names: window.__J.names, sec: window.__J.sec, marks: window.__marks, programs: renderer.info.programs.length })), r = { site: SITE, level: LEVEL, errs, marks, programs, big, names, sec: sec.map(s => ({ ...s, gpu: (load.find(q => Math.floor(q[0]) === s.t + 1) || load.find(q => Math.floor(q[0]) === s.t) || [])[1] })) };
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(r));
  const late = r.sec.filter(s => s.t > 25), sum = (l, k) => l.reduce((a, s) => a + (s[k] || 0), 0), med = v => v.sort((a, b) => a - b)[v.length >> 1];
  console.log('page errors', errs.length, errs[0] || '', '| programs now', programs, '| linked in the first 25 s', sum(r.sec.filter(s => s.t <= 25), 'link'), 'after', sum(late, 'link'));
  console.log(marks.map(m => m.join(' ')).join('\n')); console.log('graphics process, % of one core: usual', med(late.map(s => s.gpu || 0)), '| uniform calls a frame, usual', med(late.filter(s => s.frames).map(s => Math.round(s.uni / s.frames))));
  console.log('the 25 worst seconds of the graphics process after 25 s:'); late.slice().sort((a, b) => (b.gpu || 0) - (a.gpu || 0)).slice(0, 25).sort((a, b) => a.t - b.t).forEach(s => console.log(`${s.t} s: ${s.gpu} % | programs ${s.link} waited ${s.waitMs.toFixed(0)} ms | textures ${s.tex} (${s.texMs.toFixed(0)} ms) | shapes ${s.buf} (${(s.bufKB / 1024).toFixed(1)} MB) | uniforms a frame ${Math.round(s.uni / Math.max(1, s.frames))} | frames ${s.frames}, longest ${s.worst.toFixed(0)} ms`));
  console.log('biggest sendings of shapes after 25 s (second, who, MB):'); Object.entries(big).filter(([k]) => +k.split(' ')[0] > 25).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(' ', k, v.toFixed(1)));
  { const n = {}; names.filter(q => q[0] > 25).forEach(q => { n[q[1]] = (n[q[1]] || 0) + 1; }); console.log('programs made after 25 s, by kind:', JSON.stringify(n)); }
  const c = (k, q) => { const a = late.map(s => s[k] || 0), b = late.map(s => s[q] || 0), n = a.length, ma = sum(late, k) / n, mb = sum(late, q) / n; let x = 0, y = 0, z = 0; a.forEach((v, i) => { x += (v - ma) * (b[i] - mb); y += (v - ma) ** 2; z += (b[i] - mb) ** 2; }); return (x / Math.sqrt(y * z)).toFixed(2); };
  console.log('goes with the graphics process load: programs', c('link', 'gpu'), 'textures', c('tex', 'gpu'), 'shapes MB', c('bufKB', 'gpu'), 'uniforms', c('uni', 'gpu'), 'draws', c('draws', 'gpu'));
  await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
