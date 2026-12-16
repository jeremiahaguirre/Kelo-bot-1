const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webp':'image/webp','.jpg':'image/jpeg' };
let ROOT = process.argv[2];
const server = http.createServer((req, res) => { let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
server.listen(8941, async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 960, height: 540 } }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  let errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8941/'); await p.waitForTimeout(15000);
  const before = await p.evaluate(() => { state.wallet = (state.wallet||0); state.unlockedLA = true;
    state.workshop = state.workshop || {}; state.workshop.skidBay = [{ name: 'A large bronze propeller casting', key: 'taurus', where: 'pad', at: 1 }];
    state.belongings.push({ name: 'OldSaveMarker hammer', category: 'tool' });
    savePersistentBrainState(); return { wallet: state.wallet, bel: state.belongings.length, ls: Object.keys(localStorage).length,
      keys: Object.keys(state).length, wallet2: typeof laWallet !== 'undefined' ? JSON.stringify(laWallet).slice(0,80) : null }; });
  const errsMain = errs.length; errs = [];
  const dump = await p.evaluate(() => JSON.stringify(Object.assign({}, localStorage)));
  ROOT = process.argv[3];
  await p.goto('http://localhost:8941/'); await p.waitForTimeout(15000);
  const after = await p.evaluate(() => ({ wallet: state.wallet, bel: state.belongings.length, ls: Object.keys(localStorage).length,
    marker: state.belongings.some(x => x.name === 'OldSaveMarker hammer'), skid: (state.workshop && state.workshop.skidBay || []).map(r => r.where),
    drawnAtBay: scene.children.filter(o => o.userData && o.userData.skidRec).map(o => [o.position.x.toFixed(2), o.position.z.toFixed(2)]) }));
  console.log(JSON.stringify({ errsMain, before, after, errsBranch: errs.length, e: errs.slice(0,3), dumpKeys: Object.keys(JSON.parse(dump)).length }));
  await b.close(); server.close();
});
