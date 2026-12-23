// Which shaders are made after the showing: when, for what, and in what each differs from the nearest one that was there already.
//   node scripts/late-shaders.cjs <name=siteDir>[,...] [high|balanced|fast] [seconds]     ROUTE='5,2 18,7.2'   SIZE=390x844   SAVE=file.json
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const SITES = process.argv[2].split(',').map(s => s.split('=')), LEVEL = process.argv[3] || 'high', SECS = Number(process.argv[4] || 20), E = process.env, [W, H] = (E.SIZE || '1280x720').split('x').map(Number);
function inPage(o) {
  if (!localStorage.getItem('__probe')) { for (const k in o.save || {}) localStorage.setItem(k, o.save[k]); localStorage.setItem('__probe', '1'); }
  localStorage.setItem('kelo-graphics', o.level); localStorage.setItem('kelo1_perf_level', 'high');
  let seed = 7; Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const S = window.__l = { shown: 0, had: 0, late: [] }, pr = WebGL2RenderingContext.prototype;
  for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => {};
  const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[m] = () => {}; return x; };
  const src = pr.shaderSource; pr.shaderSource = function (s, x) { return src.call(this, s, /gl_Position/.test(x) ? '#version 300 es\nvoid main(){gl_Position=vec4(0.);}' : '#version 300 es\nprecision mediump float;out vec4 c;void main(){c=vec4(0.);}'); };
  const known = new Map(), parts = p => String(p.cacheKey).split(','), name = q => { const r = []; for (; q && q.parent && r.length < 4; q = q.parent) { const u = q.userData || {}, s = u.itemName || u.buildingModel || u.what || q.name; if (s) r.push(String(s).slice(0, 36)); } return r.join(' < '); };
  const near = p => { const a = parts(p); let best = null; for (const [q, b] of known) { if (q === p || q.name !== p.name || a.length !== b.length) continue; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(`${i}: ${b[i].slice(0, 26)} -> ${a[i].slice(0, 26)}`); if (!best || d.length < best.length) best = d; } return best ? best.slice(0, 8).join(' | ') + (best.length > 8 ? ` (${best.length})` : '') : 'none of its make'; };
  const tick = () => {
    try {
      if (typeof decideNextAction === 'function') { if (!S.held) { S.held = true; decideNextAction = async () => {}; } runAutonomousLifeTick = runFamiliarRoutineTick = doWhenFree = () => false; if (state.botPos && !(o.route && S.shown)) state.targetPos = { x: state.botPos.x, z: state.botPos.z }; }
      if (!S.shown && typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame !== null && renderer.info.render.frame > keloShaderWarmup.frame && renderer.domElement.style.opacity === '1') {
        S.shown = performance.now(); renderer.info.programs.forEach(p => known.set(p, parts(p))); S.had = known.size;
        if (o.route) (async () => { await new Promise(r => setTimeout(r, 5000)); for (const [x, z] of o.route) await keloGoTo({ x, z }, 20000, 1); })();
      }
      if (S.shown) { const fresh = renderer.info.programs.filter(p => !known.has(p)); if (fresh.length) {
        const of = new Map(); scene.traverse(q => { [].concat(q.material || []).forEach(m => { const P = renderer.properties.get(m); (P.programs ? [...P.programs.values()] : [P.currentProgram]).forEach(p => { if (p && fresh.includes(p)) { if (!of.has(p)) of.set(p, []); of.get(p).push([q, m]); } }); }); });
        fresh.forEach(p => { const u = of.get(p) || [], [q, m] = u[0] || []; S.late.push({ at: +((performance.now() - S.shown) / 1000).toFixed(1), kind: p.name, n: u.length, what: q ? `${name(q) || q.type} [${m.name || m.type}${m.transparent ? ' see-through' : ''}] ${q.visible ? '' : 'hidden'}` : 'nothing in the scene wears it', near: near(p) }); });
        fresh.forEach(p => known.set(p, parts(p))); } }
    } catch (e) { S.err = String(e.stack).slice(0, 300); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
(async () => {
  for (const [name, dir] of SITES) {
    const srv = await serve(path.resolve(dir)), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 600 })).newPage();
    await p.addInitScript(inPage, { level: LEVEL, save: E.SAVE ? JSON.parse(fs.readFileSync(E.SAVE, 'utf8')) : null, route: E.ROUTE ? E.ROUTE.split(' ').map(q => q.split(',').map(Number)) : null });
    await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.__l && window.__l.shown, null, { timeout: 60000, polling: 200 }); await p.waitForTimeout(SECS * 1000);
    const S = await p.evaluate(() => window.__l); await b.close(); srv.close();
    console.log(`${name}: ${S.had} at the showing, ${S.late.length} after it ${S.err || ''}`); S.late.forEach(l => console.log(`  ${l.at} s ${l.kind} x${l.n} ${l.what}\n        ${l.near}`));
  }
})().catch(e => { console.error(e); process.exit(1); });
