// Usage: node harness.js <scenario>   (server must be running on :8765 from the repo root)
const { chromium } = require('playwright');
const path = require('path');
const V = path.join(__dirname, 'vendor');
const OUT = path.join(__dirname, 'shots');
require('fs').mkdirSync(OUT, { recursive: true });

const http = require('http'), fs = require('fs');
const ROOT = process.env.KELO_ROOT || '/home/user/jeremiahaguirre/kelo-bot-1';
const PORT = +process.env.PORT || 8765;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
function startServer() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      fs.readFile(p, (err, data) => {
        if (err) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    srv.listen(PORT, () => resolve(srv));
  });
}

(async () => {
  const server = await startServer().catch(() => null);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: +process.env.VW || 1280, height: +process.env.VH || 800 }, deviceScaleFactor: process.env.VW && +process.env.VW < 600 ? 2 : 1, isMobile: Boolean(process.env.VW && +process.env.VW < 600), hasTouch: Boolean(process.env.VW && +process.env.VW < 600) });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('console.error:', m.text()); });
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('three.min.js')) return route.fulfill({ path: path.join(V, 'three.min.js'), contentType: 'application/javascript' });
    if (u.includes('OrbitControls.js')) return route.fulfill({ path: path.join(V, 'OrbitControls.js'), contentType: 'application/javascript' });
    if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(V, 'tailwind.js'), contentType: 'application/javascript' });
    if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' });
    if (u.includes('generativelanguage') || u.includes('anthropic.com')) return route.fulfill({ status: 500, body: '{}' });
    if (u.includes('wikipedia.org') && /summary\/kalimba/i.test(u)) return route.fulfill({ body: JSON.stringify({ type: 'standard', title: 'Kalimba', extract: 'The kalimba is a musical instrument of the lamellophone family, consisting of a wooden board with attached metal tines.' }), contentType: 'application/json' });
    if (u.includes('wikipedia.org') && /summary\/Quokka/i.test(u)) return route.fulfill({ body: JSON.stringify({ type: 'standard', title: 'Quokka', extract: 'The quokka is a small macropod about the size of a domestic cat, found on islands off Western Australia. It is known for its smiling face.' }), contentType: 'application/json' });
    if (u.includes('wikipedia.org')) return route.fulfill({ body: '{"query":{"search":[]}}', contentType: 'application/json' });
    if (u.startsWith(`http://localhost:${PORT}`)) return route.continue();
    return route.fulfill({ status: 404, body: '' });
  });
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 420000 });
  await page.waitForTimeout(4000);
  const shot = async name => { try { await page.screenshot({ path: path.join(OUT, name + '.png'), timeout: 300000 }); console.log('shot', name); } catch (e) { console.log('shot FAILED (load)', name); } };
  const look = (px, py, pz, tx, ty, tz) => page.evaluate(([px, py, pz, tx, ty, tz]) => {
    state.cameraMode = 'none';
    camera.position.set(px, py, pz);
    if (typeof controls !== 'undefined' && controls) { controls.target.set(tx, ty, tz); controls.update(); } else camera.lookAt(tx, ty, tz);
  }, [px, py, pz, tx, ty, tz]);
  await page.waitForFunction(() => typeof wkSendList === 'function' && typeof WORKSHOP_MACHINES !== 'undefined', null, { timeout: 300000 });
  await page.waitForTimeout(2000);
  const r = await page.evaluate(() => {
    const out = {};
    const def = WORKSHOP_MACHINES.avid4896;
    workshopState().known.avid4896 = true;
    const before = state.requestsToUser.length;
    out.ready1 = machineReady('avid4896');
    const lists = () => state.requestsToUser.filter(r => r.wk);
    out.listsAfter1 = lists().length; out.lines = lists()[0] && lists()[0].lines.map(l => l.name);
    out.singleRequestsAdded = state.requestsToUser.length - before - lists().length;
    machineReady('avid4896'); out.listsAfter2 = lists().length; out.lineCount2 = lists()[0].lines.length;
    out.awaitedAll = missingSupplies(def).every(k => supplyAwaited(k));
    // flood the post tab with 20 other requests and trim
    for (let i = 0; i < 20; i++) addItemRequest('Test thing ' + i, 'tool', 'test', 'test');
    if (typeof savePersistentBrainStateNow === 'function') savePersistentBrainStateNow(); else savePersistentBrainState();
    out.listSurvivesTrim = lists().length === 1;
    // render the Post tab and click Send all
    renderAllUI();
    const id = lists()[0].id;
    sendRoadworkList(id, null, 'tester');
    out.mailboxParcels = state.mailbox.filter(m => /For the Avid/.test(m.note || '')).length;
    out.listFulfilled = state.requestsToUser.find(r => r.id === id).fulfilled;
    out.stillAwaited = missingSupplies(def).every(k => supplyAwaited(k));
    out.cardHtml = typeof roadworkListCardHtml === 'function' ? roadworkListCardHtml(state.requestsToUser.find(r => r.id === id)).length : 0;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  // pick up the mail and check the machine becomes ready
  const r2 = await page.evaluate(async () => {
    const ps = state.mailbox.filter(m => /For the Avid/.test(m.note || ''));
    for (const p of ps) { state.mailbox.splice(state.mailbox.indexOf(p), 1); try { await Promise.race([openParcel(p), new Promise(res => setTimeout(res, 20000))]); } catch (e) { return { err: e.message }; } }
    return { missingAfterPickup: missingSupplies(WORKSHOP_MACHINES.avid4896), ready: machineReady('avid4896', {}, { quiet: true }) };
  });
  console.log(JSON.stringify(r2));
  console.log('pageErrors', errors.length, errors.slice(0, 3));
  await browser.close(); if (server) server.close();
})();
