// What the graphics side is given to do second by second over a long play (BUG-646): shader programs linked, the time the page waits for them, uniform calls,
// pictures and shapes sent, and the processor time of the browser's graphics process (Linux /proc; the draws themselves are left out, so what is left there is
// shaders, uploads and the calls' own cost). Real time, his own way through a list of places.
//   node scripts/shader-jolts.cjs <site> [balanced|fast|high] [minutes=10] [out.json] [plan=long|still|start|la]
// long: winter day in the valley, into five buildings, night, more snow, LA there and home. still: he stands where he is. start: the first minutes only (he stands).
// la: 20 s at home, then the real trip (put at the station's door, the walks left out, the rides and the tunnel whole), 40 s in LA. Both end by themselves; minutes is then the most.
// (LA is waited for, never gone past by the clock; until Camera #7 it was laTripTeleport, which builds LA in one go without the tunnel's black: no player comes there that way)
// THREADS of the graphics process are told apart: CrGpuMain takes the calls, the others compile, link and work pictures out.
// PAR=1: the page is told that shaders are built side by side (KHR_parallel_shader_compile); the software drawing here does not have it. The answer 'ready' then comes
// from a fence behind each link. It shows what the game ASKS for at once on a computer that has it, not what that computer's driver does.
// TWINS=1: which shaders need not exist: programs three.js keeps apart that are the same text for the graphics card (as the browser translates it, unused lines gone). Not for timing.
// LAMPS=1: how many lamps the shaders are made for, how many are shown and how many shine, each time that changes. HOUR=22: that hour from the start.
// BACK=1 (la): 8 s in LA, then the train home and 15 s there.
// STALL=1: every graphics call that holds the page up over 300 ms: which one, for which shader, asked by whom; and every program thrown away within 5 s of its making (the driver then stands still, now and then, for seconds).
// INIT='js': run in the page before he sets off (to try something without a build)
const fs = require('fs'), path = require('path'), { serve, levelOf } = require('./perf-lib.cjs'), { chromium } = require('playwright'), { execSync } = require('child_process');
const [SITE = '_site', LEVEL = 'balanced', MIN = '10', OUT = '', PLAN = 'long'] = process.argv.slice(2), PAR = process.env.PAR === '1'; levelOf(LEVEL);
const { prepare } = require('./all-jobs-list.cjs');
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 640, height: 400 }, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(String(e.message || e))); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  if (process.env.STALL === '1') await page.addInitScript(() => {
    const pr = WebGL2RenderingContext.prototype, T = window.__stalls = [], nm = new WeakMap(), born = new WeakMap(), last = [], who = () => { Error.stackTraceLimit = 30; return (new Error().stack.match(/at (?:async )?([\w$.]+) \(/g) || []).slice(1).map(q => q.replace(/^at (async )?/, '').replace(' (', '')).join(' < '); }, src = pr.shaderSource, at = pr.attachShader;
    pr.shaderSource = function (o, t) { nm.set(o, (/#define SHADER_NAME (.*)/.exec(t) || [])[1] || (/#define SHADER_TYPE (.*)/.exec(t) || [])[1]); return src.call(this, o, t); }; pr.attachShader = function (p, o) { nm.set(p, nm.get(o)); return at.call(this, p, o); };
    for (const m of Object.getOwnPropertyNames(pr)) { const d = Object.getOwnPropertyDescriptor(pr, m); if (typeof d.value !== 'function' || /^uniform/.test(m)) continue; const f = d.value;
      pr[m] = function (...a) { const t = performance.now(); if (m === 'linkProgram') born.set(a[0], t); if (m === 'deleteProgram' && t - born.get(a[0]) < 5000) T.push(`${(t / 1000).toFixed(1)} s YOUNG ${nm.get(a[0])} thrown away after ${Math.round(t - born.get(a[0]))} ms | ${who()}`); const r = f.apply(this, a), ms = performance.now() - t; if (/^(link|delete(Program|Shader)|fence)/.test(m)) { last.push(`${m} ${nm.get(a[0]) || ''}@${(t / 1000).toFixed(2)}`); if (last.length > 8) last.shift(); }
        if (ms > 300) { T.push(`${(t / 1000).toFixed(1)} s ${m} ${nm.get(a[0]) || ''} ${typeof a[1] === 'number' ? a[1] : ''} ${Math.round(ms)} ms | ` + who() + ' | before it: ' + last.join(', ')); } return r; }; }
  });
  if (process.env.TWINS === '1') await page.addInitScript(() => {
    const pr = WebGL2RenderingContext.prototype, at = new WeakMap(), text = new WeakMap(), T = window.__twins = [], a = pr.attachShader, l = pr.linkProgram, src = pr.shaderSource;
    pr.shaderSource = function (o, t) { text.set(o, t); return src.call(this, o, t); }; pr.attachShader = function (p, o) { at.set(p, [...(at.get(p) || []), o]); return a.call(this, p, o); };
    pr.linkProgram = function (p) { l.call(this, p); const x = this.getExtension('WEBGL_debug_shaders'), q = at.get(p) || [], n = /#define SHADER_NAME (.*)/.exec(text.get(q[0]) || ''), t = /#define SHADER_TYPE (.*)/.exec(text.get(q[0]) || '');
      T.push({ p, s: +(performance.now() / 1000).toFixed(1), name: n ? n[1] : '', type: t ? t[1] : '', gl: q.map(o => x.getTranslatedShaderSource(o)) }); };
  });
  await page.addInitScript(([level, par]) => {
    localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_perf_level', 'high');
    const pr = WebGL2RenderingContext.prototype, J = window.__J = { sec: [], now: null }, blank = t => ({ t, link: 0, shader: 0, waitMs: 0, uni: 0, tex: 0, texMs: 0, buf: 0, bufKB: 0, frames: 0, worst: 0, draws: 0 }), S = () => { const t = Math.floor(performance.now() / 1000); if (!J.now || J.now.t !== t) J.sec.push(J.now = blank(t)); return J.now; };
    J.tick = S; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => { S().draws++; };
    const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[m] = () => { S().draws++; }; return x; };
    window.__has = Boolean(document.createElement('canvas').getContext('webgl2').getExtension('KHR_parallel_shader_compile'));
    if (par) {
      const ext = pr.getExtension, link = pr.linkProgram, ask = pr.getProgramParameter, F = new WeakMap();
      pr.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : ext.call(this, n); };
      pr.linkProgram = function (p) { link.call(this, p); J.fly = (J.fly || 0) + 1; const s = J.tick(); s.fly = Math.max(s.fly || 0, J.fly); F.set(p, this.fenceSync(this.SYNC_GPU_COMMANDS_COMPLETE, 0)); this.flush(); };
      pr.getProgramParameter = function (p, k) { if (k !== 0x91B1) return ask.call(this, p, k); const f = F.get(p); if (!f) return true; if (this.getSyncParameter(f, this.SYNC_STATUS) !== this.SIGNALED) return false; this.deleteSync(f); F.delete(p); J.fly--; return true; };
    }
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
  }, [LEVEL, PAR]);
  // (the browser's graphics process: its processor time so far, in ms)
  const gpuPid = () => { try { return execSync(`pgrep -P ${kids(process.pid).join(',')} -f -- --type=gpu-process | head -1`).toString().trim(); } catch (e) { return ''; } };
  const kids = p => { const out = [p]; for (let i = 0; i < out.length; i++) try { execSync(`pgrep -P ${out[i]}`).toString().split('\n').filter(Boolean).forEach(q => out.push(+q)); } catch (e) {} return out; };
  await page.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 });
  const pid = gpuPid(), cpu = () => { try { const f = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+f[11] + +f[12]) * 10; } catch (e) { return NaN; } };
  // (its threads by name, in ms so far)
  const threads = () => { const t = {}; try { for (const id of fs.readdirSync(`/proc/${pid}/task`)) try { const q = fs.readFileSync(`/proc/${pid}/task/${id}/stat`, 'utf8'), n = q.slice(q.indexOf('(') + 1, q.lastIndexOf(')')).replace(/[\d/:]+$/, ''), f = q.slice(q.lastIndexOf(')') + 2).split(' '); t[n] = (t[n] || 0) + (+f[11] + +f[12]) * 10; } catch (e) {} } catch (e) {} return t; };
  let wasT = threads();
  const load = []; let was = cpu(), at = Date.now(); const sampler = setInterval(async () => { const c = cpu(), n = Date.now(), v = (c - was) / (n - at) * 100; const T = threads(), d = {}; for (const k in T) { const q = Math.round((T[k] - (wasT[k] || 0)) / (n - at) * 100); if (q > 2) d[k] = q; } wasT = T; was = c; at = n; try { load.push([await page.evaluate(() => performance.now() / 1000), +v.toFixed(0), d]); } catch (e) {} }, 1000);
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5, null, { timeout: 120000 });
  await page.evaluate('window.__prepare = ' + prepare.toString() + '; 0');
  await page.evaluate(({ plan, minutes, lamps, hourAt, init, back }) => {
    window.__marks = []; const mark = w => window.__marks.push([+(performance.now() / 1000).toFixed(1), w, renderer.info.programs.length]), wait = ms => new Promise(r => setTimeout(r, ms));
    const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    // (when the picture is let in: js/scene.js fadeInWorldWhenReady)
    { const c = renderer.domElement, look = () => { if (c.style.opacity === '1') mark('picture shown (first drawn ' + (keloShaderWarmup.t0 + keloShaderWarmup.ms | 0) + ' ms)'); else setTimeout(look, 16); }; look(); }
    // The real trip, the walks left out; the black: from the tunnel's fade to the light at the other end
    const ride = async () => {
      await ensureLaLoaded(); laSetUnlocked(true, 'test'); const walk = tripWalk, goTo = laWalkTo, fade = laFade, life = laLife; let dark = 0; if (window.__twins) LA_TIME_SCALE = 0.05;   // (not timed: no long ride)
      tripWalk = async (pts, ...a) => { const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); }; laWalkTo = async () => true; laLife = () => {};
      laFade = (on, ...a) => { const t = performance.now(); if (on) { dark = t; mark('black'); } else mark('light again, black for ' + ((t - dark) / 1000).toFixed(2) + ' s'); return fade(on, ...a); };
      for (let i = 0; i < 100; i++) { if (keloIsFree()) { const e = laHomeStation().entrance; put(e.x + 3, e.z + 3); laTripStart('test'); if (laTrip.busy) break; } state.isBusy = false; await wait(200); }
      for (let i = 0; i < 900 && laTrip.busy && laTrip.phase !== 'la'; i++) await wait(200); mark(laTrip.phase === 'la' ? 'in LA' : 'ERR not in LA: ' + laTrip.phase); return () => { laLife = life; tripWalk = walk; laWalkTo = goTo; };
    };
    if (lamps) { let last = ''; setInterval(() => { try { const S = steadyLights, c = [0, 0, 0, 0]; S.known.forEach(l => { if (steadyLightsCounted(l, camera)) { const k = l.isPointLight ? 0 : 2; c[k]++; if (l.intensity > 0) c[k + 1]++; } }); const t = `lamps made for ${S.want.point},${S.want.spot} goal ${S.goal ? S.goal.point : '-'} | point shown ${c[0]} shining ${c[1]} | spot shown ${c[2]} shining ${c[3]} | waiting ${S.held.size} | ${laTrip.phase}`; if (t !== last) mark(last = t); } catch (e) {} }, 100); }
    if (hourAt) { const c = ensureCalendar(); c.epoch -= ((hourAt - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; }
    if (init) (0, eval)(init);
    (async () => {
      if (plan === 'la') { decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; }   // (nothing of his own under way when he sets off)
      state.cameraMode = 'follow'; state.followCam = true; mark('start'); await wait(20000); mark('20 s');
      if (plan === 'still') return;
      if (plan === 'start') { await wait(minutes * 60000 - 25000); return mark('end'); }
      if (plan === 'la') { await ride(); await wait(back ? 8000 : 40000); if (back) { mark('homewards'); laTripReturn(); for (let i = 0; i < 900 && laTrip.phase !== 'home'; i++) await wait(200); mark('home ' + laTrip.phase); await wait(15000); } return mark('end'); }
      const prepare = window.__prepare; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const hour = h => { const c = ensureCalendar(); c.epoch -= ((h - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; }, idle = async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await wait(200); };
      ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 15 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; hour(14); mark('things of his own'); await prepare('la', wait, put, {}); await wait(15000);
      const S = minutes * 60000 - 60000, part = S / 9, go = async (w, f) => { mark(w); const t = performance.now(); try { await Promise.race([f(), wait(part)]); } catch (e) { mark('ERR ' + String(e && e.message).slice(0, 80)); } await wait(Math.max(0, part - (performance.now() - t))); };
      const walk = (x, z) => { state.targetPos = { x, z }; };
      await go('round the town', async () => { await idle(); put(20, 20); for (const [x, z] of [[30, -5], [5, -8], [-25, 5], [11, 12]]) { walk(x, z); await wait(part / 5); } });
      await go('NetNode', async () => { await idle(); put(6, 8); await browseInternet('bridges'); });
      await go('Workshop: a machine job', async () => { await idle(); await runMachineJob('woodturning', {}); });
      await go('dusk and night', async () => { hour(16.4); put(20, 5); await wait(part * 0.4); hour(21); walk(-20, 5); await wait(part * 0.4); });
      mark('to LA'); hour(17); await ride();   // (however long it takes)
     
      await go('LA, evening', async () => { hour(19); await wait(part); });
      mark('homewards'); laTripReturn(); for (let i = 0; i < 1200 && laTrip.phase !== 'home'; i++) await wait(200); mark('home ' + laTrip.phase);
      await go('farm land and quarry', async () => { await idle(); hour(12); put(300, -24); await wait(part * 0.3); put(-200, -260); await wait(part * 0.3); });
      await go('standing at home', async () => { put(11, 12); });
      mark('end');
    })();
  }, { plan: PLAN, minutes: +MIN, lamps: process.env.LAMPS === '1', hourAt: +(process.env.HOUR || 0), init: process.env.INIT || '', back: process.env.BACK === '1' });
  await page.waitForFunction(() => window.__marks.some(m => m[1] === 'end'), null, { timeout: MIN * 60000 + (PLAN === 'long' ? 240000 : 0), polling: 500 }).catch(() => {}); clearInterval(sampler);
  const { sec, marks, programs, big, names, has, keys, twins, stalls } = await page.evaluate(() => ({ big: window.__J.big, names: window.__J.names, sec: window.__J.sec, marks: window.__marks, programs: renderer.info.programs.length, has: window.__has, stalls: window.__stalls, twins: window.__twins && window.__twins.map(({ p, ...q }) => { const k = renderer.info.programs.find(z => z.program === p); return { ...q, key: k ? k.cacheKey : '' }; }), keys: renderer.info.programs.map(p => [p.name, p.usedTimes, p.cacheKey]) })), r = { site: SITE, level: LEVEL, plan: PLAN, par: PAR, has, keys, twins, load, errs, marks, programs, big, names, sec: sec.map(s => ({ ...s, gpu: (load.find(q => Math.floor(q[0]) === s.t + 1) || load.find(q => Math.floor(q[0]) === s.t) || [])[1] })) };
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(r));
  const late = r.sec.filter(s => s.t > 25), sum = (l, k) => l.reduce((a, s) => a + (s[k] || 0), 0), med = v => v.sort((a, b) => a - b)[v.length >> 1];
  console.log('page errors', errs.length, errs[0] || '', '| programs now', programs, '| linked in the first 25 s', sum(r.sec.filter(s => s.t <= 25), 'link'), 'after', sum(late, 'link'));
  console.log('this browser builds shaders side by side (KHR_parallel_shader_compile):', has, PAR ? '| the page was told so (PAR=1)' : '');
  // Each stretch: the graphics process a second, its threads, shaders and the longest frame
  { const at = w => (marks.find(m => m[1].startsWith(w)) || [])[0], part = (n, a, b) => { if (a === undefined || b === undefined) return; const L = load.filter(q => q[0] > a && q[0] <= b + 1), v = L.map(q => q[1]), T = {}, secs = r.sec.filter(s => s.t >= Math.floor(a) && s.t <= b); if (!v.length) return; L.forEach(q => { for (const k in q[2]) T[k] = (T[k] || 0) + q[2][k] / v.length; });
      console.log(`PART ${n} (${a} to ${b} s): graphics process mean ${Math.round(v.reduce((x, y) => x + y, 0) / v.length)} %, highest ${Math.max(...v)} %, seconds over 200 %: ${v.filter(q => q > 200).length}, over 300 %: ${v.filter(q => q > 300).length} | shaders linked ${sum(secs, 'link')}, most in a second ${Math.max(0, ...secs.map(s => s.link))} | ${PAR ? `under way at once, most ${Math.max(0, ...secs.map(s => s.fly || 0))} | ` : ''}longest frame ${Math.round(Math.max(0, ...secs.map(s => s.worst)))} ms, seconds with one over 100 ms: ${secs.filter(s => s.worst > 100).length} | threads ${Object.entries(T).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, q]) => k + ' ' + Math.round(q)).join(', ')}`); };
    const end = sec[sec.length - 1].t, black = at('black'), light = at('light again'), shown = at('picture shown');
    part('start until the picture', 0, shown); part('picture + 25 s', shown, Math.min(end, shown + 25)); if (black === undefined && PLAN !== 'long') part('after that', shown + 25, end); part('black', black, light); if (light !== undefined) part('LA, first 40 s', light, Math.min(end, light + 40, at('homewards') || end));
    { const B = marks.filter(m => m[1] === 'black')[1], E = marks.filter(m => m[1].startsWith('light again'))[1]; if (B && E) { part('black on the way home', B[0], E[0]); part('home again', E[0], end); } } const go = marks.find(m => /\| (ticket|waiting)$/.test(m[1])); if (go && black) part('station and train', go[0], black); }
  console.log(marks.map(m => m.join(' ')).join('\n')); console.log('graphics process, % of one core: usual', med(late.map(s => s.gpu || 0)), '| uniform calls a frame, usual', med(late.filter(s => s.frames).map(s => Math.round(s.uni / s.frames))));
  console.log('the 25 worst seconds of the graphics process after 25 s:'); late.slice().sort((a, b) => (b.gpu || 0) - (a.gpu || 0)).slice(0, 25).sort((a, b) => a.t - b.t).forEach(s => console.log(`${s.t} s: ${s.gpu} % | programs ${s.link} waited ${s.waitMs.toFixed(0)} ms | textures ${s.tex} (${s.texMs.toFixed(0)} ms) | shapes ${s.buf} (${(s.bufKB / 1024).toFixed(1)} MB) | uniforms a frame ${Math.round(s.uni / Math.max(1, s.frames))} | frames ${s.frames}, longest ${s.worst.toFixed(0)} ms`));
  console.log('biggest sendings of shapes after 25 s (second, who, MB):'); Object.entries(big).filter(([k]) => +k.split(' ')[0] > 25).sort((a, b) => b[1] - a[1]).slice(0, 14).forEach(([k, v]) => console.log(' ', k, v.toFixed(1)));
  { const n = {}; names.filter(q => q[0] > 25).forEach(q => { n[q[1]] = (n[q[1]] || 0) + 1; }); console.log('programs made after 25 s, by kind:', JSON.stringify(n)); }
  const c = (k, q) => { const a = late.map(s => s[k] || 0), b = late.map(s => s[q] || 0), n = a.length, ma = sum(late, k) / n, mb = sum(late, q) / n; let x = 0, y = 0, z = 0; a.forEach((v, i) => { x += (v - ma) * (b[i] - mb); y += (v - ma) ** 2; z += (b[i] - mb) ** 2; }); return (x / Math.sqrt(y * z)).toFixed(2); };
  console.log('goes with the graphics process load: programs', c('link', 'gpu'), 'textures', c('tex', 'gpu'), 'shapes MB', c('bufKB', 'gpu'), 'uniforms', c('uni', 'gpu'), 'draws', c('draws', 'gpu'));
  if (stalls) console.log('STALLS ' + stalls.length + '\n' + stalls.join('\n'));
  if (twins) { const m = new Map(); twins.forEach(q => { const k = q.gl.join('\n//\n'); m.set(k, [...(m.get(k) || []), q]); }); const v = [...m.values()].filter(q => q.length > 1).sort((a, b) => b.length - a.length);
    console.log(`TWINS: ${twins.length} programs made, ${m.size} different for the graphics card`); v.forEach(q => console.log(' ', q.length + 'x', q.map(z => `${z.name}@${z.s}`).join(', '))); }
  await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
