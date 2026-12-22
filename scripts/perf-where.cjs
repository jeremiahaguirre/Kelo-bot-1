// Where one frame goes, per area: draws and triangles of each pass grouped by what they belong to, shadow lights and map
// sizes, the lights every shader counts, the post passes and their buffers, and the JS self time of a held camera.
//   node scripts/perf-where.cjs <siteDir> <out.json> [high] [town,workshop,la] [setup js]      (GL draws are only counted)
const path = require('path'), fs = require('fs'), { SourceMapConsumer } = require('source-map-js');
const maps = {}, where = (site, f) => { const file = f.url.split('/').pop().split('?')[0], p = path.join(site, 'js', file + '.map'); if (!(file in maps)) maps[file] = fs.existsSync(p) ? new SourceMapConsumer(JSON.parse(fs.readFileSync(p, 'utf8'))) : null; const o = maps[file] && maps[file].originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber }); return (f.functionName || 'anon') + (o && o.source ? ' ' + o.source.split('/').slice(-1) + ':' + o.line : ' ' + file + ':' + f.lineNumber); };
const { serve, boot, holdArea } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', AREAS = 'town,workshop,la', SETUP = ''] = process.argv.slice(2), PROF_MS = Number(process.env.PROF_MS || 8000);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true });
  if (SETUP) await page.evaluate(SETUP);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await page.evaluate(() => {
    const W = window.__w = { on: false, d: null };
    const name = o => { const l = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name) l.unshift(q.name); return (l[0] || '') + (l.length > 1 ? ' > ' + l[l.length - 1] : '') + (l.length ? '' : o.type + ':' + (o.material && (o.material.name || o.material.type)) + ' ' + (o.userData.finish || '')); };
    let phase = 'other', who = null, light = '';
    const rbd = renderer.renderBufferDirect;
    renderer.renderBufferDirect = function (cam, sc, geo, mat, obj) { who = obj; try { return rbd.apply(this, arguments); } finally { who = null; } };
    window.__draw = tris => { if (!W.d) return; const p = W.d[phase] || (W.d[phase] = { draws: 0, tris: 0, by: {} }); p.draws++; p.tris += tris; if (who) { const k = name(who), b = p.by[k] || (p.by[k] = [0, 0]); b[0]++; b[1] += tris; } };
    const rr = renderer.render; renderer.render = function (sc, cam) { const was = phase, t = renderer.getRenderTarget(); phase = sc === scene ? 'main' : sc.isScene ? 'extra' : 'post'; if (W.d) W.d.renders.push([phase, sc.overrideMaterial ? 'override' : (sc.material && (sc.material.name || sc.material.type)) || sc.name || '', t ? t.width + 'x' + t.height + (t.samples ? ' x' + t.samples : '') : 'screen']); try { return rr.apply(this, arguments); } finally { phase = was; } };
    const sm = renderer.shadowMap, sr = sm.render; sm.render = function (lights, ...a) { const was = phase; phase = 'shadow'; if (W.d) W.d.shadowLights.push(...lights.map(l => [l.type, l.name, l.shadow.mapSize.x, l.shadow.autoUpdate, l.shadow.needsUpdate])); try { return sr.call(this, lights, ...a); } finally { phase = was; } };
    const rw = renderWorld; renderWorld = function () { if (W.on) { W.on = false; W.d = { renders: [], shadowLights: [] }; } try { return rw.apply(this, arguments); } finally { if (W.d) { W.last = W.d; W.d = null; } } };
  });
  const out = {};
  for (const area of AREAS.split(',')) {
    await holdArea(page, area); await page.waitForTimeout(Number(process.env.SETTLE || 8000));
    const frames = await page.evaluate(async () => { const l = []; for (let i = 0; i < 6; i++) { __w.last = null; __w.on = true; while (!__w.last) await new Promise(r => setTimeout(r, 20)); l.push(__w.last); } return l; });
    const info = await page.evaluate(() => { const L = {}; scene.traverseVisible(o => { if (o.isLight) { const k = o.type + (o.castShadow ? ' shadow' : '') + (o.intensity ? '' : ' (zero)'); L[k] = (L[k] || 0) + 1; } }); const st = renderer.properties.get(scene); return { lights: L, programs: renderer.info.programs.length, ratio: renderer.getPixelRatio(), want: typeof steadyLights !== 'undefined' ? steadyLights.want : null, casters: (() => { let n = 0; scene.traverseVisible(o => { if (o.isMesh && o.castShadow) n++; }); return n; })() }; });
    const f0 = await page.evaluate(() => renderer.info.render.frame); await cdp.send('Profiler.start'); await page.waitForTimeout(PROF_MS); const prof = (await cdp.send('Profiler.stop')).profile;
    const rendered = await page.evaluate(() => new Promise(r => { const a = performance.now(); let n = 0; const t = () => (++n < 60 ? requestAnimationFrame(t) : r((performance.now() - a) / 60)); requestAnimationFrame(t); }));
    const by = new Map(), kids = new Map(prof.nodes.map(n => [n.id, n])), self = {}, total = {}; prof.samples.forEach((s, i) => by.set(s, (by.get(s) || 0) + prof.timeDeltas[i] / 1000));
    const parent = new Map(); prof.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
    by.forEach((ms, id) => { const nm = n => where(path.resolve(SITE), n.callFrame); const k = nm(kids.get(id)); self[k] = (self[k] || 0) + ms; const seen = new Set(); for (let q = id; q; q = parent.get(q)) { const t = nm(kids.get(q)); if (!seen.has(t)) { seen.add(t); total[t] = (total[t] || 0) + ms; } } });
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ' ' + (v / (PROF_MS / rendered)).toFixed(2));
    out[area] = { info, frameMs: rendered, frames: frames.map(f => Object.fromEntries(['main', 'shadow', 'post', 'extra'].filter(k => f[k]).map(k => [k, [f[k].draws, Math.round(f[k].tris)]]))), last: frames.slice(-2), self: top(self, 30), total: top(total, 70) };
    const F = frames[frames.length - 1], say = p => F[p] ? Object.entries(F[p].by).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12).map(([k, v]) => `${k} ${v[0]}/${Math.round(v[1] / 1000)}k`).join('; ') : '-';
    console.log(`== ${area} frame ${rendered.toFixed(1)} ms`, JSON.stringify(info), JSON.stringify(out[area].frames));
    console.log('shadow lights', JSON.stringify(F.shadowLights), '\nrenders', JSON.stringify(F.renders)); console.log('MAIN', say('main')); console.log('SHADOW', say('shadow')); console.log('TOTAL ms a frame', top(Object.fromEntries(Object.entries(total).filter(([k]) => !/three|kelo-vendor|^\(/.test(k))), 45).join('; ')); console.log('SELF ms a frame', out[area].self.slice(0, 16).join('; '));
  }
  console.log('page errors', errors.length, errors.slice(0, 2).join(' | ')); fs.writeFileSync(OUT, JSON.stringify(out)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
