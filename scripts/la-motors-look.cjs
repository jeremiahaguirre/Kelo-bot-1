// Pacific Motors from fixed places, in the lot's own frame (js/lamotors.js laMotorsFrame: x east, z south from Ocean Avenue, units):
// node scripts/la-motors-look.cjs _site <fast|balanced|high> <outdir> <hour> <view,view|all> [width] [height] [dpr]
// (views '-': it stays open and takes lines of views from its input; 'hour 20' sets the time, 'size 1000 1160' the picture's, 'eval <js>' prints what it gives; an empty line ends it)
// a view is a name of VIEWS or name:x,y,z,lookx,looky,lookz[,fov][,open]   (open: roofs off, his room's lamp on)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [,, ROOT, GFX, OUT, HOUR, WHICH = 'all', VW = 1200, VH = 675, DPR = 1] = process.argv;
require('./perf-lib.cjs').levelOf(GFX); fs.mkdirSync(OUT, { recursive: true });
const VIEWS = {
  above: [63, 190, 74, 63, 0, 73.9, 50], corner: [-14, 26, -24, 40, 0, 30, 50], street: [30, 4.5, -26, 34, 3, 6, 50], back: [140, 44, 170, 60, 0, 60, 50]
};
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +VW, height: +VH }, deviceScaleFactor: +DPR }), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^LA |la-motors/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(g => { localStorage.setItem('kelo-graphics', g); const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, GFX);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`);
  await p.waitForFunction(() => typeof ensureLaLoaded === 'function' && typeof renderWorld === 'function' && typeof renderer !== 'undefined' && renderer, null, { timeout: 60000 });
  await new Promise(r => setTimeout(r, 6000));
  await p.evaluate(async h => {
    await ensureLaLoaded(); await new Promise(r => setTimeout(r, 1000)); if (!laUnlocked()) laSetUnlocked(true, 'test'); laLife = () => {};
    const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments); const q = window.__h ?? h; return { ...r, hour: q, isNight: q < 6 || q > 20 }; };
    window.__rw = renderWorld; renderWorld = () => {}; laSceneEnter(); laShowLayers(true); renderWorld = () => {};
  }, +HOUR);
  await p.evaluate(async () => { if (typeof LA_MOTORS_SEEN !== 'undefined') Object.assign(LA_MOTORS_SEEN, { show: 1e4, rooms: 1e4, work: 1e4, parts: 1e4 }); if (typeof laMotorsReady === 'function') await laMotorsReady(laWorld); });
  await new Promise(r => setTimeout(r, 2500));
  const info = await p.evaluate(() => { const F = laMotorsFrame(laWorld); window.__F = { x: F.x0 + LA_ORIGIN.x, z: F.z0 + LA_ORIGIN.z }; return { x0: F.x0, z0: F.z0, w: F.w, d: F.d, bounds: laWorld.bounds, build: laWorld.buildTimes.laMotors }; });
  const take = async WHICH => {
  const all = WHICH === 'all' ? Object.keys(VIEWS) : WHICH.split(';').flatMap(s => s.includes(':') ? [s] : s.split(','));
  for (const s of all) {
    const [name, nums] = s.split(':'), parts = nums ? nums.split(',') : VIEWS[name].map(String), open = parts.includes('open'), v = parts.filter(x => x !== 'open').map(Number);
    const how = await p.evaluate(({ v, open }) => {
      const s = laWorld.shops.motors, R = (laWorld.roofs || []).filter(r => r.group === s.g);
      R.forEach(r => laShellShow(r, !open)); laInteriorLight(open || v[7] ? s : null);
      const c = [v[0] + __F.x, v[1], v[2] + __F.z], l = [v[3] + __F.x, v[4], v[5] + __F.z];
      if (v[6]) { camera.fov = v[6]; camera.updateProjectionMatrix(); }
      exploreCameraUpdate = () => { camera.position.set(...c); controls.target.set(...l); camera.lookAt(...l); return true; }; if (laWorld.motors) laWorld.motors.at = 0; return R.length;
    }, { v, open });
    await new Promise(r => setTimeout(r, 350));
    const d = await p.evaluate(() => { for (let i = 0; i < 3; i++) window.__rw(); const q = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; return [renderer.domElement.toDataURL('image/jpeg', 0.92), q]; });
    fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(d[0].split(',')[1], 'base64')); console.log(name, JSON.stringify(d[1]), how);
  }
  console.log('done');
  };
  if (WHICH !== '-') await take(WHICH); else { console.log('ready'); for await (const l of require('readline').createInterface({ input: process.stdin })) { if (!l.trim()) break; if (/^hour /.test(l)) await p.evaluate(h => { window.__h = h; }, +l.slice(5)); else if (/^size /.test(l)) { const [w, h] = l.slice(5).split(' ').map(Number); await p.setViewportSize({ width: w, height: h }); } else if (/^eval /.test(l)) console.log(JSON.stringify(await p.evaluate(l.slice(5)).catch(e => e.message)), '\ndone'); else await take(l.trim()).catch(e => console.log('done', e.message)); } }
  console.log('errors', errs.length, errs.slice(0, 4).join(' | '), JSON.stringify(info)); await b.close(); process.exit(0);
});
