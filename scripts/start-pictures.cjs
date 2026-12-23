// The same places, hour and lens in two built sites, once everything has loaded: is anything missing or different after the start was changed?
//   node scripts/start-pictures.cjs <siteA> <siteB> <outDir> [high|balanced|fast] [town,workshop,northyard] [12.5,1]
// A is opened twice: A against A is what differs from start to start by itself (clouds, birds, where he stands). He, the animals and the clouds are hidden.
const path = require('path'), fs = require('fs'), { serve, boot, holdArea } = require('./perf-lib.cjs');
const [A, B, OUT, LEVEL = 'high', AREAS = 'town,workshop', HOURS = '12.5,1'] = process.argv.slice(2);
const shoot = (page, hour) => page.evaluate(hour => {
  const now = performance.now(), pn = performance.now, rnd = Math.random; performance.now = () => now; Math.random = () => 0.5; window.__nodraw = false;
  const hid = [], hide = o => { if (o && o.visible) { o.visible = false; hid.push(o); } };
  try {
    applySkyForHour(hour, 200);
    for (let i = 0; i < 40; i++) { updateRealism(100, 0); lookFrame(now); }
    hide(keloGroup); if (typeof cloudGroup !== 'undefined') hide(cloudGroup); if (typeof cloudPuffs !== 'undefined') hide(cloudPuffs);
    if (typeof lookPuffs !== 'undefined') hide(lookPuffs); scene.children.forEach(o => { if (/cloud|puff|bird|companion|animal/i.test(o.name)) hide(o); });
    LOOK_GROUND_U.keloTime.value = 100;
    for (let i = 0; i < 4; i++) { if (typeof lookAOPass !== 'undefined' && lookAOPass) lookAOPass.lastViewMatrix.elements[0] = NaN; renderWorld(); }
    return renderer.domElement.toDataURL();
  } finally { hid.forEach(o => { o.visible = true; }); performance.now = pn; Math.random = rnd; window.__nodraw = true; }
}, hour);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const shots = {}, keys = []; let page0 = null, close = [];
  for (const [n, site] of [['a', A], ['a2', A], ['b', B]]) {
    const srv = await serve(path.resolve(site)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: 640, height: 400 });
    for (const area of AREAS.split(',')) { await holdArea(page, area); await page.waitForTimeout(9000);
      for (const h of HOURS.split(',')) { const k = `${area}-${h}`; if (!keys.includes(k)) keys.push(k); (shots[k] ||= {})[n] = await shoot(page, Number(h)); fs.writeFileSync(path.join(OUT, `${LEVEL}-${k}-${n}.png`), Buffer.from(shots[k][n].split(',')[1], 'base64')); } }
    if (errors.length) console.log(n, 'page errors', errors.length, errors[0]);
    if (n === 'b') page0 = page; close.push(() => { srv.close(); return browser.close(); }); if (n !== 'b') await close.pop()();
  }
  for (const k of keys) {
    const r = await page0.evaluate(async s => { const get = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const [a, a2, b] = [await get(s.a), await get(s.a2), await get(s.b)], cmp = (p, q) => { let n = 0, sum = 0; for (let i = 0; i < p.length; i += 4) { const m = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); sum += m; if (m > 12) n++; } return `${(n / p.length * 400).toFixed(2)} % of the dots by more than 12, mean ${(sum / p.length * 4).toFixed(2)}`; };
      return { same: cmp(a, a2), b: cmp(a, b) }; }, shots[k]);
    console.log(`${LEVEL} ${k}: A against A ${r.same} | A against B ${r.b}`);
  }
  for (const f of close) await f();
})().catch(e => { console.error(e); process.exit(1); });
