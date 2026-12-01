// Old-save items check. MODE=dump on main: stores a set of items (tools, belongings, toy, weld kit, wreck
// pieces, a machine, an AI-designed item) on the Storehouse shelves and saves. MODE=check on the branch:
// loads that save, lists every stored copy, builds each shelf model and checks it carries the new look
// (item wear), checks nothing is lost or duplicated, then reloads twice and compares.
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = process.env.KELO_ROOT, PORT = +process.env.PORT || 8941, SAVE = process.env.SAVE;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const ITEMS = ['claw hammer', 'socket wrench set', 'tape measure', 'reading glasses', 'teddy bear', 'welding helmet', 'MIG welder', 'Bent burner frame', 'Cracked wicker basket', 'drill press', 'moon lamp'];
(async () => {
  const srv = http.createServer((req, res) => { const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); });
  await new Promise(r => srv.listen(PORT, r));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => { const u = route.request().url(); if (u.includes('cdn.tailwindcss.com')) return route.fulfill({ path: path.join(__dirname, 'vendor', 'tailwind.js'), contentType: 'application/javascript' }); if (u.includes('phosphor-icons')) return route.fulfill({ body: '', contentType: 'application/javascript' }); if (u.startsWith(`http://localhost:${PORT}`)) return route.continue(); return route.fulfill({ status: 404, body: '' }); });
  if (process.env.MODE === 'check') await page.addInitScript(all => { try { if (!sessionStorage.getItem('kelo-test-injected')) { localStorage.clear(); for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); sessionStorage.setItem('kelo-test-injected', '1'); } } catch (e) {} }, JSON.parse(fs.readFileSync(SAVE, 'utf8')));
  const ready = async () => { await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && typeof state !== 'undefined' && typeof storehouseGroup !== 'undefined' && storehouseGroup, null, { timeout: 900000 }); await page.waitForFunction(() => { try { return !!localStorage.getItem('kelo1_fresh_world_2026_11_17'); } catch (e) { return true; } }, null, { timeout: 900000 }); await page.waitForTimeout(12000); await page.evaluate(() => { runAutonomousLifeTick = () => {}; state.isCollectingMail = true; }); };
  await page.goto(`http://localhost:${PORT}/index.html`, { timeout: 900000 });
  await ready();
  // close-ups of three shelf spots: tools (slots 8-10), belongings (3-4), a big item (5, the drill press)
  const closeups = async (tag) => {
    if (!process.env.SHOTS) return;
    fs.mkdirSync(process.env.SHOTS, { recursive: true });
    await page.evaluate(() => { state.calendar = { epoch: Date.now(), startDayOfYear: 180, startHour: 12 }; applyTimeOfDay(); if (typeof applySeasonLook === 'function') applySeasonLook(); });
    await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '.ui-toast, #storyCard, [id*="story"], [class*="toast"] { display: none !important; }'; document.head.appendChild(st);
      const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
    for (const [name, slots] of [['tools', [8, 9, 10]], ['belongings', [3, 4]], ['bigitem', [5]]]) {
      await page.evaluate(slots => {
        const pts = slots.map(i => storehouseSlotFor(i)).filter(Boolean).map(a => storehouseGroup.localToWorld(new THREE.Vector3(a.slot.x, a.slot.y, a.slot.z)));
        const c = pts.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / pts.length);
        const r = storehouseSlotFor(slots[0]).slot.rotY + storehouseGroup.rotation.y;
        state.cameraMode = 'none'; state.botPos = { x: 9.6, z: -9 }; state.targetPos = { ...state.botPos };
        camera.position.set(c.x + Math.sin(r) * 1.9, c.y + 0.75, c.z + Math.cos(r) * 1.9); controls.target.set(c.x, c.y + 0.2, c.z); controls.update();
      }, slots);
      await page.waitForTimeout(9000);
      await page.screenshot({ path: path.join(process.env.SHOTS, `${tag}-${name}.png`), timeout: 600000 });
      console.log('shot', tag, name);
    }
  };
  if (process.env.MODE === 'dump') {
    await page.evaluate(items => {
      state.itemDesigns = state.itemDesigns || {};
      state.itemDesigns['moon lamp'] = { parts: [{ shape: 'sphere', size: [0.5, 0.5, 0.5], position: [0, 0.6, 0], color: '#e8e4d0' }, { shape: 'cylinder', size: [0.25, 0.3, 0.25], position: [0, 0.15, 0], color: '#3a3f46' }], at: Date.now() };
      // owned the way the game owns things (the shelves hold a copy of each)
      state.toolInventory.push('claw hammer', 'socket wrench set', 'tape measure', 'welding helmet', 'MIG welder', 'drill press');
      state.toys.push({ name: 'teddy bear' });
      state.belongings.push({ name: 'reading glasses', category: 'thing' }, { name: 'Bent burner frame', category: 'thing' }, { name: 'Cracked wicker basket', category: 'thing' }, { name: 'moon lamp', category: 'thing' });
      syncStoreCopies(); renderStorehouseShelves3D();
      savePersistentBrainStateNow();
    }, ITEMS);
    await page.waitForTimeout(3000);
    await closeups('before');
    const all = await page.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    fs.writeFileSync(SAVE, JSON.stringify(all));
    console.log('dumped', JSON.stringify(await page.evaluate(() => (state.storeCopies || []).map(c => [c.id, c.name, c.slot]))));
    const saved = JSON.parse(all.kelo1_brain_v4 || '{}');
    console.log('in the save:', JSON.stringify({ storeCopies: (saved.storeCopies || []).length, tools: saved.toolInventory, toys: (saved.toys || []).length, belongings: (saved.belongings || []).length }));
  } else {
    const snap = () => page.evaluate(() => {
      const copies = (state.storeCopies || []).map(c => [c.id, c.name, c.slot, !!c.out]);
      const look = copies.map(([id, name]) => {
        const m = buildItemModel3D(name, { label: false });
        let mats = 0, worn = 0;
        m.traverse(o => { if (o.isMesh && o.material && o.material.isMeshStandardMaterial) { mats++; if (o.material.userData.lookWear || o.material.transparent || !o.geometry.attributes.uv) worn++; } });
        return [name, mats, worn];
      });
      return { copies, ids: new Set(copies.map(c => c[0])).size, look, tools: state.toolInventory.slice(), designs: Object.keys(state.itemDesigns || {}) };
    });
    const a = await snap();
    console.log('loaded', JSON.stringify(a));
    await closeups('after');
    await page.evaluate(() => savePersistentBrainState()); await page.waitForTimeout(1500);
    await page.reload({ timeout: 900000 }); await ready();
    const b = await snap();
    await page.evaluate(() => savePersistentBrainState()); await page.waitForTimeout(1500);
    await page.reload({ timeout: 900000 }); await ready();
    const c = await snap();
    const same = (x, y) => JSON.stringify(x.copies) === JSON.stringify(y.copies) && JSON.stringify(x.tools) === JSON.stringify(y.tools);
    const allNew = a.look.every(([, mats, worn]) => mats > 0 && worn === mats);
    console.log('RESULT', JSON.stringify({ copies: a.copies.length, uniqueIds: a.ids, allNewLook: allNew, notNew: a.look.filter(([, m, w]) => w !== m), reload1Same: same(a, b), reload2Same: same(b, c) }));
  }
  console.log('page errors:', errors.length ? errors : 'none');
  await browser.close(); srv.close();
})();
