// The real LA trip there and back in the built site, every frame timed: how long the freezes are.
//   npm run build:site && node scripts/la-entry-probe.cjs [--site dir] [--graphics fast|balanced|high]
//        [--size 320x180] [--shots dir] [--out file.json] [--there-only] [--verbose] [--nodraw] [--over 100] [--walk]
//   --walk: he starts 30 units from the station and really walks to it and up to the platform (without it he is put there);
//   the run ends when the train leaves. --lamps 4: so many lamps come on at home as the train leaves, and as it comes back
// Runs laTripStart() (he walks in, buys his ticket, rides, LA is built in the tunnel), a while in LA, then
// laTripReturn(). For each trip phase: the longest page tasks (JS on the main thread; PerformanceObserver longtask)
// , the longest blocks of the page's own work (CPU profile; with and without waiting for shaders) and the longest gaps between frames (these include SwiftShader's drawing: compare runs on the same machine only).
// The walks are skipped and the rides shortened, so a run takes about a minute; the building, the
// throwing away and the first drawing of each world run at full cost.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(opt('site', path.join(__dirname, '..', '_site'))), GFX = opt('graphics', 'fast');
require(require('path').join(__dirname, '../../../scripts/perf-lib.cjs')).levelOf(GFX);   // (an unknown name is refused, not played as balanced)
const [VW, VH] = String(opt('size', '320x180')).split('x').map(Number), SHOTS = opt('shots', null), OUT = opt('out', null);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
// eslint-disable-next-line no-unused-vars
/* global THREE, laSetPhase:writable, laTrip, laWorld, laUnlocked, laSetUnlocked, ensureLaLoaded, laTripStart, laTripReturn, keloIsFree, laHomeStation, indoorTrip, tripWalk:writable, laRun:writable, laWalkTo:writable, laLife:writable, state, camera, renderer, scene, steadyLights, steadyLightsCounted, LA_TIME_SCALE:writable */
server.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: VW, height: VH } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = [], warns = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^LA /.test(m.text())) warns.push(m.text()); });
  // (--nodraw: the drawing itself is left out, as in scripts/perf-probe.cjs; what is left is the page's own work and the shaders)
  if (opt('nodraw', false)) await p.addInitScript(() => { for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[m] = () => {}; const ge = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m in x) if (/^multiDraw/.test(m)) x[m] = () => {}; return x; }; });
  await p.addInitScript(g => {
    try { localStorage.setItem('kelo-graphics', g); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
    const P = window.__p = { tasks: [], gaps: [], last: 0 };
    const phase = () => { try { return laTrip.phase; } catch (e) { return 'boot'; } };
    new PerformanceObserver(l => { for (const e of l.getEntries()) P.tasks.push({ at: e.startTime, ms: Math.round(e.duration) }); }).observe({ type: 'longtask' });
    P.phases = []; let ph = null;
    const raf = window.requestAnimationFrame.bind(window), tick = ts => {
      // (free will held off from the first frame until the trip starts: nothing of his is under way to interrupt)
      try { if (!P.go) state.isBusy = true; } catch (e) {}
      const n = phase(); if (n !== ph) {
        let lights = null; try { const c = { shown: 0, held: steadyLights.want.point }; scene.traverse(o => { if (o.isPointLight && !o.userData.keloStandIn && steadyLightsCounted(o, camera)) c.shown++; }); lights = c; } catch (e) {}
        P.phases.push({ at: performance.now(), phase: n, lights }); ph = n;
      }
      let i = null; try { i = renderer.info; } catch (e) {}
      if (P.keys === undefined) P.keys = 0; if (i && i.programs && i.programs.length > P.keys) { if (P.work) P.work.new = i.programs.slice(P.keys).map(q => q.name + (q.usedTimes > 1 ? '*' + q.usedTimes : '')).join(','); P.keys = i.programs.length; }
      const c = i ? [i.programs ? i.programs.length : 0, i.memory.textures, i.memory.geometries] : [0, 0, 0], was = P.info || c; P.info = c;
      if (P.last) P.gaps.push({ at: P.last, ms: Math.round(ts - P.last), made: c.map((v, k) => v - was[k]), work: P.work || {} }); P.last = ts; P.work = {}; raf(tick);
    }; raf(tick);
  }, GFX);
  await p.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' }); await sleep(12000);
  await p.evaluate(async ([real, lamps]) => {
    await ensureLaLoaded(); await new Promise(r => setTimeout(r, 1500));
    if (!laUnlocked()) laSetUnlocked(true, 'test');
    if (real) await new Promise(r => setTimeout(r, 12000));   // (the railway he has just unlocked is built and drawn first)
    // what ran in each frame: named functions timed (inclusive)
    const P = window.__p, time = n => { const f = window[n]; if (typeof f !== 'function') return; window[n] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { P.work = P.work || {}; P.work[n] = Math.round((P.work[n] || 0) + performance.now() - t); } }; };
    ['laBuildWorld', 'laWorldDispose', 'laShowLayers', 'laSceneEnter', 'laSceneExit', 'laBuildTrain', 'laDisposeTrain', 'renderWorld', 'shaderWarmBuild', 'shaderWarmWalk', 'laSceneBuildFrames', 'savePersistentBrainState', 'chunkFrame', 'updateRealism', 'normaliseRealModel', 'putRealModelIn'].forEach(time);
    // the entry's own stages: how many frames and how long
    P.stages = [];
    ['laInFrames', 'laLetModelsIn', 'laPrepareInFrames', 'laFirstDraw', 'laHomeFirstDraw'].forEach(n => { const f = window[n]; if (typeof f !== 'function') return; window[n] = async function (...a) { const t = performance.now(), i = P.gaps.length, g = renderer.info.programs.length; try { return await f.apply(this, a); } finally { P.stages.push(`${n} @${laTrip.phase}: ${P.gaps.length - i} frames, ${Math.round(performance.now() - t)} ms, longest ${Math.max(0, ...P.gaps.slice(i).map(q => q.ms))} ms, programs +${renderer.info.programs.length - g}`); } }; });
    // what a picture had to make or wait for a shader for, by the thing drawn
    P.late = []; const direct = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { const n = renderer.info.programs.length, t = performance.now(); try { return direct.apply(this, arguments); } finally { const ms = performance.now() - t; if (ms > 10 || renderer.info.programs.length > n) { let q = obj; const names = []; while (q && q !== scene) { if (q.name) names.push(q.name); q = q.parent; } P.late.push(`${laTrip.phase} ${Math.round(t)} ${names.reverse().slice(0, 2).join('/') || obj.type} ${mat.type}:${mat.name} ${Math.round(ms)} ms +${renderer.info.programs.length - n}`); } } };
    const comp = renderer.compile.bind(renderer); renderer.compile = (...a) => { const t = performance.now(); try { return comp(...a); } finally { P.work = P.work || {}; P.work.compile = Math.round((P.work.compile || 0) + performance.now() - t); } };
    { const L = renderer.info.programs, push = L.push; P.made = []; let ctx = '';
      const sig = k => { const q = k.split(','), i = q.indexOf('highp'); return i < 0 ? '?' : 'sun' + q[i+34] + ' dir' + q[i+35] + ' pt' + q[i+36] + ' sp' + q[i+37] + ' h' + q[i+39] + ' sh' + q.slice(i+41, i+45).join('') + ' env' + q[i+5] + ' tm' + q[i+49] + ' out' + (q[i+1]||'').slice(0,6); };
      L.push = function (p) { P.made.push({ at: performance.now(), f: P.gaps.length, ph: laTrip.phase, k: p.cacheKey, s: sig(p.cacheKey), n: p.name, ctx: P.ctx || 'draw' }); return push.call(this, p); };
      const c2 = renderer.compile; renderer.compile = function (...a) { const w = P.ctx; P.ctx = 'compile:' + (new Error().stack.split('\n').slice(2, 7).map(x => (x.match(/at (?:async )?([\w.$]+)/) || [])[1]).join('<')); try { return c2.apply(this, a); } finally { P.ctx = w; } };
      const d2 = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { const w = P.ctx; let q = obj; const names = []; while (q && q !== scene) { if (q.name) names.push(q.name); q = q.parent; } P.ctx = 'draw ' + names.reverse().slice(0, 3).join('/') + ' ' + mat.type + ':' + mat.name; try { return d2.apply(this, arguments); } finally { P.ctx = w; } };
      P.cnt = []; const ff = steadyLightsFrame; steadyLightsFrame = function (cam, inPlay) { const r = ff.apply(this, arguments), S = steadyLights, v = [laTrip.phase, laTrip.building ? 'B' : '', laTrip.warming ? 'W' : '', cam.layers.mask, inPlay ? 'draw' : 'ask', 'want', S.want.point, S.want.spot, 'goal', S.goal ? S.goal.point + '/' + S.goal.spot : '-', 'on', S.known.filter(l => l.isPointLight && steadyLightsCounted(l, cam)).length, 'held', S.held.size].join(' '); if (P.cntWas !== v) { P.cntWas = v; P.cnt.push(P.gaps.length + ' ' + v); } return r; };
    }
    LA_TIME_SCALE = 1;
    if (lamps) { const set = laSetPhase; laSetPhase = p => { set(p); if (p === 'riding-out' || p === 'tunnel-back') for (let i = 0; i < lamps; i++) { const l = new THREE.PointLight(0xff8a3d, 2, 18, 2); l.position.set(20 + i, 3, 20); scene.add(l); } }; }
    const walk = tripWalk, goTo = laWalkTo;
    tripWalk = async (pts, ...a) => { if (real && /station|ticket|waiting|boarding/.test(laTrip.phase)) return walk(pts, ...a); const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); };
    laWalkTo = async (...a) => (real && laTrip.phase === 'to-station' ? goTo(...a) : true);
    const tween = laRun; laRun = async (...a) => { const k = LA_TIME_SCALE; LA_TIME_SCALE = 0.05; try { return await tween(...a); } finally { LA_TIME_SCALE = k; } }; laLife = () => {};
  }, [Boolean(opt('walk', false)), Number(opt('lamps', 0))]);
  // The page's own work: a CPU profile of the trip, one sample a millisecond. A block is a stretch of it without a pause
  // (the software drawing here is '(program)', outside the page's code; waiting for a shader is inside it)
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  const zero = await p.evaluate(() => performance.now());
  const start = Date.now(); let went = false;
  while (!went && Date.now() - start < 60000) {
    went = await p.evaluate(real => {
      window.__p.go = true; state.isBusy = false;
      if (typeof keloIsFree === 'function' && !keloIsFree()) return false;
      const e = laHomeStation().entrance; state.botPos = real ? { x: e.x + 21, z: e.z + 21 } : { x: e.x + 3, z: e.z + 3 }; state.targetPos = { ...state.botPos };
      window.__trip = laTripStart('probe'); return laTrip.busy;
    }, Boolean(opt('walk', false)));
    if (!went) await sleep(500);
  }
  const wait = async (want, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(w => laTrip.phase === w, want)) return true; await sleep(300); } return false; };
  if (opt('walk', false)) {
    const there = await wait('riding-out', 110000), P = await p.evaluate(() => window.__p), at = t => { let r = 'boot'; for (const q of P.phases) if (q.at <= t) r = q.phase; return r; };
    console.log('the station walk', there ? 'to its end' : 'NOT to its end', 'page errors', errs.length, JSON.stringify(P.phases.map(q => [q.phase, Math.round(q.at)])));
    const over = Number(opt('over', 0)) || 100, shown = P.gaps.filter(g => /station|ticket|waiting|boarding/.test(at(g.at)));
    console.log('frames', shown.length, 'mean', Math.round(shown.reduce((a, g) => a + g.ms, 0) / shown.length * 10) / 10, 'ms');
    console.log(shown.filter(g => g.ms >= over).map(g => `${at(g.at)} ${g.ms} ms, +${g.made} at ${Math.round(g.at)} ${JSON.stringify(g.work)}`).join('\n') + '\nLATE ' + (P.late || []).join('\nLATE '));
    await b.close(); server.close(); process.exit(errs.length || !there ? 1 : 0);
  }
  const inLa = await wait('la', 90000);
  if (!inLa) { console.log('not in LA', JSON.stringify({ went, errs, phases: await p.evaluate(() => window.__p.phases) })); process.exit(1); }
  await sleep(6000);
  const buildMs = await p.evaluate(() => ({ parallelCompile: Boolean(renderer.extensions.has('KHR_parallel_shader_compile')), total: laTrip.buildMs, longestSlice: Math.round(laTrip.sliceMs || laTrip.buildMs), times: laWorld && laWorld.buildTimes }));
  const count = await p.evaluate(() => { let n = 0, tri = 0; const names = {}; laWorld.group.traverse(o => { if (o.isMesh && !(o.userData && o.userData.laShared)) { n++; const g = o.geometry; tri += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); names[o.name] = 1; } }); return { meshes: n, tris: Math.round(tri), ticks: laWorld.ticks.length, places: Object.keys(laWorld.places || {}).length, shops: Object.keys(laWorld.shops || {}).length }; });
  let home = null;
  if (inLa && !opt('there-only', false)) { await p.evaluate(() => { laTripReturn(); }); home = await wait('home', 90000); await sleep(3000); }
  const P = await p.evaluate(() => window.__p);
  const phaseAt = t => { let r = 'boot'; for (const q of P.phases) if (q.at <= t) r = q.phase; return r; };
  const { profile } = await cdp.send('Profiler.stop'), nodes = new Map(profile.nodes.map(n => [n.id, n.callFrame.functionName])), blocks = [];
  { let at = 0, b = null, gap = 0; profile.samples.forEach((id, k) => { const d = profile.timeDeltas[k] / 1000, n = nodes.get(id); at += d; if (n === '(program)' || n === '(idle)') { gap += d; if (b && gap > 4) { blocks.push(b); b = null; } } else { if (!b) b = { at: zero + at, ms: 0, shader: 0, fns: {} }; b.ms += d; b.fns[n] = (b.fns[n] || 0) + d; gap = 0; if (/^(getProgram|getShader|linkProgram|compileShader|getActive)/.test(n)) b.shader += d; } }); if (b) blocks.push(b); }
  const slowBlocks = blocks.filter(b => b.ms > 80 && /tunnel|arriving|riding/.test(phaseAt(b.at))).map(b => `${phaseAt(b.at)} ${Math.round(b.ms)} ms: ` + Object.entries(b.fns).sort((x, y) => y[1] - x[1]).slice(0, 9).map(([n, v]) => `${n} ${Math.round(v)}`).join(', '));
  const by = list => { const o = {}; list.forEach(e => { (o[phaseAt(e.at)] = o[phaseAt(e.at)] || []).push(e.ms); }); Object.keys(o).forEach(k => { o[k] = o[k].sort((x, y) => y - x).slice(0, 6); }); return o; };
  const slow = P.gaps.filter(g => g.ms >= 120 && phaseAt(g.at) !== 'boot').map(g => `${phaseAt(g.at)} ${g.ms} ms, +${g.made[0]} programs +${g.made[1]} textures +${g.made[2]} geometries ${JSON.stringify(g.work)}`);
  const r = { slow, slowBlocks, site: ROOT, graphics: GFX, size: [VW, VH], went, inLa, home, buildMs, count, jsBlocks: by(blocks.map(b => ({ at: b.at, ms: Math.round(b.ms) }))), jsBlocksWithoutShaderWaits: by(blocks.map(b => ({ at: b.at, ms: Math.round(b.ms - b.shader) }))), longTasks: by(P.tasks), frameGaps: by(P.gaps), phases: P.phases.map(q => [q.phase, Math.round(q.at), q.lights]), errs, warns: warns.slice(0, 10) };
  r.made = P.made; r.gaps = P.gaps.map((g, i) => ({ i, ph: phaseAt(g.at), ms: g.ms, made: g.made, work: g.work })); r.cnt = P.cnt; r.late = P.late; r.stages = P.stages;
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(r, null, 1));
  if (opt('verbose', false)) console.log(JSON.stringify({ ...r, slowBlocks: undefined, jsBlocks: undefined, jsBlocksWithoutShaderWaits: undefined, slow: undefined, longTasks: undefined, frameGaps: undefined })); console.log('build', JSON.stringify(buildMs), 'page errors', errs.length, 'LA warnings', warns.length, JSON.stringify(count)); console.log(slowBlocks.join('\n')); console.log(['jsBlocks', 'jsBlocksWithoutShaderWaits', 'frameGaps'].map(k => k + ' ' + JSON.stringify(r[k])).join('\n'));
  if (opt('verbose', false)) console.log((P.stages || []).join('\n') + '\nLATE ' + (P.late || []).join('\nLATE ')); if (opt('verbose', false)) console.log(P.gaps.filter(g => g.ms >= (Number(opt('over', 0)) || 100) && phaseAt(g.at) !== 'boot').map(g => `${phaseAt(g.at)} ${g.ms} ms, +${g.made} (programs,textures,geometries) ${JSON.stringify(g.work)}`).join('\n'));
  await b.close(); server.close(); process.exit(errs.length || !inLa ? 1 : 0);
});
