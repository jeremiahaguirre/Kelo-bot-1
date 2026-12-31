// What a really drawn picture of LA costs, two builds side by side (scripts/perf-same.cjs draws nothing: it measures the processor's side only). Software GL, compare only:
// the same lens at the same spot, a one-point read after each picture so that it is finished, A B B A in turn, median. The pages stand still while the other draws.
//   node scripts/perf-drawn.cjs <siteA> <siteB> [fast|balanced|high] [hall,hallsouth,platform,forecourt] [rounds, 3: two pictures of each a round]
// SPOTS='{"name":[x,y,z,tx,ty,tz,fov]}' (LA's own numbers; {"A":[...],"B":[...]}: the same kind of place where the two builds have it elsewhere); HOUR=11; W=960 H=540; ONLY=B: one build (siteA is not opened)
// SAME=1: both are builds with the new station, one place for both. OUT=<folder>: a picture of each spot from each build
// CUTS='{"glass":["js that takes it away","js that brings it back"]}': page B, with and without in turn. REPL=<folder>: the pages stay open after that; <name>.json put there
//   {"onA"?: cuts on page A, "spots"?: [...], "rounds"?, "cuts"?: {...}, "js"?: "run on both", "jsB"?: "on B", "shots"?: "folder"} is run, the answer stands in <name>.out; end.json ends it
// CPU=1: not the clock but the processor time the drawing process itself used, all its threads together (Linux): a restless host moves the clock by a half, this by a few in a hundred
const CPU = !!process.env.CPU, gpus = () => require('fs').readdirSync('/proc').filter(q => { try { return /^\d+$/.test(q) && /--type=gpu-process/.test(require('fs').readFileSync(`/proc/${q}/cmdline`, 'utf8')); } catch (e) { return false; } });
const used = pid => { const v = require('fs').readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); return (+v[11] + +v[12]) * 10; };
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve, levelOf } = require('./perf-lib.cjs');
const [A, B, LEVEL = 'high', WHICH = 'hall,hallsouth,platform,forecourt', ROUNDS = '3'] = process.argv.slice(2); levelOf(LEVEL);
// (live's hall stands 16.64 west of the new one and its platform 8.7 lower: the lens stands in each at the same place of the building)
const IN = (x, y, z, tx, ty, tz, f, up = 0) => ({ A: [277.9 + x, y, z, 277.9 + tx, ty, tz, f], B: [294.54 + x, y + up, z, 294.54 + tx, ty + up, tz, f] });
const SPOTS = { hall: IN(25, 3, 114, 6, 4, 150, 56), hallsouth: IN(9, 3.2, 147, 19, 4.4, 108, 56), platform: IN(35, 3, 112, 35.6, 2.6, 160, 50, 8.7), forecourt: [239, 9, 195, 317, 9, 133, 40], ...JSON.parse(process.env.SPOTS || '{}') };
const med = v => { v = v.slice().sort((a, b) => a - b); return v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; }, wait = ms => new Promise(r => setTimeout(r, ms)), pc = q => `${q >= 1 ? '+' : ''}${((q - 1) * 100).toFixed(1)} %`;
async function open(site) {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, had = CPU ? gpus() : [], browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) } }), errors = [];
  page.on('pageerror', e => errors.push(e.message)); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(g => {
    localStorage.setItem('kelo-graphics', g); const raf = window.requestAnimationFrame.bind(window); let kept = []; window.__still = false;
    window.requestAnimationFrame = f => { if (!window.__still) return raf(f); kept.push(f); return 0; }; window.__stand = on => { window.__still = on; if (!on) kept.splice(0).forEach(f => raf(f)); };
    const iv = () => { try { state.isBusy = true; } catch (e) {} raf(iv); }; raf(iv);
  }, LEVEL);
  await page.goto(base + '/'); await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof ensureLaLoaded === 'function', null, { timeout: 120000, polling: 250 }); await wait(4000);
  await page.evaluate(async h => {
    window.__h = h; await ensureLaLoaded(); if (typeof laStationModels === 'function') await laStationModels(); if (typeof laKitsReady === 'function') await laKitsReady(); if (!laUnlocked()) laSetUnlocked(true, 'test'); laLife = () => {};
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: window.__h, isNight: window.__h < 6 || window.__h > 20 }; };
    window.__rw = renderWorld; renderWorld = () => {}; laSceneEnter(); laShowLayers(true);
  }, +(process.env.HOUR || 11));
  await wait(7000); return { site, srv, browser, page, errors, gpu: CPU ? gpus().find(q => !had.includes(q)) : null };
}
// The lens goes to a spot; the game runs on a moment (what is far or behind is left out by its own rules), then stands still
async function to(p, spot) {
  await p.page.evaluate(s => {
    const o = LA_ORIGIN, y = o.y || 0; __stand(false);
    exploreCameraUpdate = () => { camera.fov = s[6] || 50; camera.position.set(s[0] + o.x, s[1] + y, s[2] + o.z); controls.target.set(s[3] + o.x, s[4] + y, s[5] + o.z); camera.lookAt(controls.target); camera.updateProjectionMatrix(); return true; };
    window.__shoot = () => { exploreCameraUpdate(); camera.updateMatrixWorld(true); const g = renderer.getContext(), b = new Uint8Array(4), t = performance.now(); __rw(); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return performance.now() - t; };
  }, spot);
  await wait(1200); await p.page.evaluate(() => { __stand(true); for (let i = 0; i < 3; i++) __shoot(); });
}
const shoot = async p => { if (!CPU) return p.page.evaluate(() => __shoot()); await p.page.evaluate(() => __shoot()); const a = used(p.gpu); await p.page.evaluate(() => { __shoot(); __shoot(); }); return (used(p.gpu) - a) / 2; };
async function round(pages, job) {
  const lines = [], say = s => { lines.push(s); console.log(s); }, [a, b] = pages;
  for (const name of job.spots) {
    await Promise.all(pages.map(p => to(p, SPOTS[name][process.env.SAME ? 'B' : p.name] || SPOTS[name]))); for (const p of pages) { if (job.shots) { fs.mkdirSync(job.shots, { recursive: true }); fs.writeFileSync(`${job.shots}/${name}-${p.name}.jpg`, Buffer.from((await p.page.evaluate(() => { __shoot(); __rw(); return renderer.domElement.toDataURL('image/jpeg', 0.92); })).split(',')[1], 'base64')); } }
    if (a && b && job.rounds && !job.cutsOnly) { const T = { a: [], b: [] }; for (let i = 0; i < job.rounds; i++) for (const k of i % 2 ? 'baab' : 'abba') T[k].push(await shoot(k === 'a' ? a : b)); const x = med(T.a), y = med(T.b); say(`${name}: A ${x.toFixed(0)} B ${y.toFixed(0)} ms, ${pc(y / x)}   (the least ${Math.min(...T.a).toFixed(0)} / ${Math.min(...T.b).toFixed(0)}, ${pc(Math.min(...T.b) / Math.min(...T.a))})`); }
    for (const [cut, [off, on]] of Object.entries(job.cuts || {})) {
      let now = 'w'; const T = { w: [], o: [] }, p = job.onA ? a : b || a; for (let i = 0; i < job.rounds; i++) for (const k of i % 2 ? 'woow' : 'owwo') { if (k !== now) { await p.page.evaluate(k === 'o' ? off : on); await shoot(p); now = k; }   /* (never away twice: what it was would be lost) */ T[k].push(await shoot(p)); } if (now === 'o') await p.page.evaluate(on);
      const w = CPU ? med(T.w) : Math.min(...T.w), o = CPU ? med(T.o) : Math.min(...T.o); say(`${name}: ${cut}, ${CPU ? 'processor time' : 'the least'}: with ${w.toFixed(0)} without ${o.toFixed(0)} ms, costs ${(w - o).toFixed(0)}`);
    }
  }
  return lines.join('\n');
}
(async () => {
  const list = [process.env.ONLY === 'B' ? null : A, B], pages = []; if (CPU) for (const s of list) pages.push(s && await open(s)); else pages.push(...await Promise.all(list.map(s => s && open(s)))); pages.forEach((p, i) => { if (p) p.name = 'AB'[i]; }); const both = pages.filter(Boolean);
  await round(both.length === 2 ? both : [both[0]], { spots: WHICH.split(',').filter(Boolean), rounds: +ROUNDS, cuts: JSON.parse(process.env.CUTS || '{}'), shots: process.env.OUT });
  const R = process.env.REPL; if (R) { fs.mkdirSync(R, { recursive: true }); console.log('open'); for (;;) {
    const f = fs.readdirSync(R).find(n => /\.json$/.test(n)); if (!f) { await wait(300); continue; } let job; try { job = JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { await wait(200); continue; } fs.unlinkSync(path.join(R, f)); if (f === 'end.json') break;
    let out = ''; try { if (job.js) for (const p of both) out += p.name + ' ' + JSON.stringify(await p.page.evaluate(job.js)) + '\n'; if (job.jsB) out += 'B ' + JSON.stringify(await both.at(-1).page.evaluate(job.jsB)) + '\n';
      if (job.spots) out += await round(both, { rounds: +ROUNDS, ...job }); } catch (e) { out += 'error ' + e.message; }
    fs.writeFileSync(path.join(R, f.replace(/json$/, 'out')), out + '\n');
  } }
  for (const p of both) { if (p.errors.length) console.log(p.name, 'page errors', p.errors.length, p.errors.slice(0, 3).join(' | ')); await p.browser.close(); } process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
