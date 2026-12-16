// Live: per-frame root/hip jump getting on and off (free will paused). npm run build:site && node scripts/live-snap.cjs _site "Electric Scooter,Dump Truck"
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2]), PORT = 8941 + Math.floor(Math.random() * 50);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const NAMES = (process.argv[3] || 'Dump Truck').split(',');
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 240, height: 160 } });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/?keloadult=1`, { waitUntil: 'load' }); await p.waitForTimeout(15000);
  await p.evaluate(() => { decideNextAction = async () => {}; scheduleReturnHome = () => {};
    const base = renderer.render.bind(renderer); renderer.render = function (s, c) { scene.updateMatrixWorld(); }; });
  for (const name of NAMES) {
    const r = await p.evaluate(async (name) => {
      for (let i = 0; i < 200 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
      const v = registerVehicle(name); if (!v) return { err: 'no type' }; v.fuel = 100;
      for (let i = 0; i < 300; i++) { if (vehicleMeshes[v.id]) break; await new Promise(r => setTimeout(r, 100)); }
      await new Promise(r => setTimeout(r, 1500));
      for (let k = 0; k < 8; k++) { const sp = boardingSpot(v); if (Math.hypot(state.botPos.x - sp.x, state.botPos.z - sp.z) < 0.8) break; state.targetPos = { ...sp }; await waitForArrival(30000); }
      const cab = !!keloCabOf(vehicleMeshes[v.id]);
      const fr = []; let prev = null, on = true, n = 0;
      const W = o => o.getWorldPosition(new THREE.Vector3());
      let tp = 0; const fc = (ts) => { if (!on) return; n++; const dt = tp ? ts - tp : 0; tp = ts;
        const cur = keloClip.cur, ph = cur ? cur.A.name + ':' + cur.phase : '-';
        const P = keloGroup.position.clone(), H = W(keloLeftLeg).add(W(keloRightLeg)).multiplyScalar(0.5);
        if (prev) fr.push({ n, ph, rid: state.riding ? 1 : 0, root: P.distanceTo(prev.P) / 1.6 * 100, hip: H.distanceTo(prev.H) / 1.6 * 100, bot: Math.hypot(state.botPos.x - prev.bx, state.botPos.z - prev.bz) / 1.6 * 100, dt, k: keloClip.root && +(keloClip.root.k||0).toFixed(2), O: keloClip.root && keloClip.root.O ? +(keloClip.root.O.length()/1.6*100).toFixed(0) : null, ex: +(Math.hypot(P.x - prev.P.x, P.z - prev.P.z)/1.6*100).toFixed(1) });
        prev = { P, H, bx: state.botPos.x, bz: state.botPos.z }; requestAnimationFrame(fc); };
      requestAnimationFrame(fc);
      let dr; try { dr = await driveVehicle(v, { x: v.x + 30, z: v.z + 6 }, 'probe'); } catch (e) { return { err: 'drive ' + e }; }
      for (let i = 0; i < 100 && keloClip.cur && keloClip.cur.A.name === 'drive'; i++) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 1500)); on = false;
      // windows: mount = 20 frames before first riding frame .. first drive:loop frame; dismount = last riding frame-5 .. 40 after
      const i0 = fr.findIndex(f => f.rid), iL = fr.findIndex((f, i) => i > i0 && /drive:loop/.test(f.ph));
      let i1 = -1; for (let i = fr.length - 1; i >= 0; i--) if (fr[i].rid) { i1 = i; break; }
      const iE = fr.findIndex((f, i) => i > i1 && !/drive/.test(f.ph));
      const mx = (a, k) => a.reduce((m, f) => f[k] > m[k] ? f : m, { [k]: 0 });
      const mw = fr.slice(Math.max(0, i0 - 20), iL > 0 ? iL + 5 : i0 + 60), dw = fr.slice(Math.max(0, i1 - 5), (iE > 0 ? iE : i1 + 60) + 20);
      const s = f => f && f.n ? `${f.root.toFixed(1)}cm root/${f.hip.toFixed(1)} hip @${f.n} ${f.ph} rid${f.rid}` : '-';
      return { cab, dr: String(dr), mount: s(mx(mw, 'root')), mountHip: s(mx(mw, 'hip')), dis: s(mx(dw, 'root')), disHip: s(mx(dw, 'hip')),
        botJ: [mx(mw, 'bot').bot, mx(dw, 'bot').bot].map(x => (x || 0).toFixed(0)), around: fr.slice(Math.max(0, i0 - 2), i0 + 6).map(f => f.root.toFixed(1) + ":" + f.ph + ":dt" + f.dt.toFixed(0) + ":k" + f.k + ":O" + f.O + ":xz" + f.ex).join(' '),
        aroundOut: fr.slice(Math.max(0, i1 - 1), i1 + 5).map(f => f.root.toFixed(1) + ':' + f.ph + ':' + f.rid).join(' ') };
    }, name);
    console.log(name + ' ' + JSON.stringify(r));
  }
  console.log('page errors ' + errs.length + (errs.length ? ' ' + errs[0] : ''));
  await b.close(); server.close(); process.exit(0);
});
