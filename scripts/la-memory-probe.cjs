// What LA round trips leave behind: npm run build:site && node scripts/la-memory-probe.cjs [trips=4] [--why]   (REST=60: and after that many seconds at home)
// Heap after a garbage collection and the renderer's counts at home, after each trip there and back (LA built, lived
// in for a few seconds and thrown away, the train made and thrown away). --why: also what still holds the first trips'
// things (a heap snapshot: the shortest ways from the page to them, counted).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const N = Number(process.argv[2]) || 4, WHY = process.argv.includes('--why'), REST = Number(process.env.REST) || 0, ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* global THREE, scene, state, renderer, laTrip, laWorld, laUnlocked, ensureLaLoaded, laTripTeleport, laTripAbortHome, laBuildTrain, laPick, laPickActivity:writable, LA_ACTIVITIES */
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 160, height: 100 } }), errs = [], cdp = await p.context().newCDPSession(p);
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/^LA /.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { const f = () => { try { if (laTrip.phase === 'home') state.isBusy = true; } catch (e) { try { state.isBusy = true; } catch (e2) {} } requestAnimationFrame(f); }; f(); });
  // (nothing is really drawn: that is software drawing here and has no part in what is kept)
  await p.addInitScript(() => { for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[m] = () => {}; const ge = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m in x) if (/^multiDraw/.test(m)) x[m] = () => {}; return x; }; });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await sleep(9000);
  await p.evaluate(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); laPickActivity = () => LA_ACTIVITIES.find(a => a.key === 'stroll'); });
  await sleep(4000);
  const measure = async () => { for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(150); } const h = await cdp.send('Runtime.getHeapUsage'); return { heapMB: Math.round(h.usedSize / 104857.6) / 10, bufferMB: Math.round((h.backingStorageSize || 0) / 104857.6) / 10, ...await p.evaluate(() => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs.length })) }; };
  const rows = [], row = async i => { rows.push(await measure()); console.log(i ? 'after trip ' + i : 'at home    ', JSON.stringify(rows[i])); };
  await row(0);
  // (what was given to the graphics card during a trip and never disposed: whose it was)
  if (WHY) await p.evaluate(() => {
    const up = window._up = new Map(), add = THREE.BufferGeometry.prototype.addEventListener, inTree = g => { let r = null; scene.traverse(o => { if (!r && o.geometry === g) r = o; }); return r; };
    THREE.BufferGeometry.prototype.addEventListener = function (t, f) { if (t === 'dispose' && !up.has(this)) { const o = laTrip.phase === 'home' ? null : inTree(this), way = []; for (let q = o; q && q !== scene; q = q.parent) way.push(q.name || q.type); if (o) up.set(this, way.join(' < ')); this.__up = 1; } return add.call(this, t, f); };
    const gone = THREE.BufferGeometry.prototype.dispose; THREE.BufferGeometry.prototype.dispose = function () { this.__gone = 1; return gone.call(this); };
    window._leftUp = () => { const n = {}; up.forEach((w, g) => { if (!g.__gone && !inTree(g)) { const k = `${w} [${Math.round(Object.values(g.attributes).reduce((t, a) => t + (a.array ? a.array.byteLength : 0), 0) / 1024)} kB]`; n[k] = (n[k] || 0) + 1; } }); up.clear(); return n; };
  });
  for (let i = 1; i <= N; i++) {
    await p.evaluate(async ([n, why]) => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      for (let k = 0; ; k++) { state.isBusy = false; if (laTripTeleport()) break; if (k > 200) throw new Error('no trip'); await wait(100); }
      await wait(3500);
      laTrip.train = laBuildTrain(); laTrip.walkRoot.add(laTrip.train.group); await wait(1500);
      if (why) {
        class LeftBehind { constructor(k) { this.k = k; } }
        [laWorld.group, laWorld.floors, laTrip.train.group].forEach(g => g.traverse(o => { o.__left = new LeftBehind(n); if (o.geometry && !o.geometry.__left) o.geometry.__left = new LeftBehind(n); }));
        laWorld.__left = new LeftBehind(n);
      }
      laTripAbortHome(true); await wait(1200);
    }, [i, WHY]);
    if (WHY && i === N) console.log('on the graphics card, never disposed:', JSON.stringify(await p.evaluate(() => window._leftUp()), null, 1));
    await row(i);
  }
  if (REST) { await sleep(REST * 1000); const r = await measure(); console.log(`after ${REST} s of rest at home`, JSON.stringify(r)); }
  const mb = r => r.heapMB; console.log(`kept a trip, after the first: ${Math.round((mb(rows[N]) - mb(rows[1])) / Math.max(1, N - 1) * 10) / 10} MB heap, ${Math.round((rows[N].bufferMB - rows[1].bufferMB) / Math.max(1, N - 1) * 10) / 10} MB buffers; page errors ${errs.length} ${errs.slice(0, 3).join(' | ')}`);
  if (WHY) {
    const parts = []; cdp.on('HeapProfiler.addHeapSnapshotChunk', c => parts.push(c.chunk));
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    const s = JSON.parse(parts.join('')), M = s.snapshot.meta, NF = M.node_fields, EF = M.edge_fields, nf = NF.length, ef = EF.length, ns = s.nodes, es = s.edges, str = s.strings;
    const nN = NF.indexOf('name'), nE = NF.indexOf('edge_count'), eT = EF.indexOf('type'), eN = EF.indexOf('name_or_index'), eTo = EF.indexOf('to_node'), types = M.edge_types[eT], count = ns.length / nf;
    const first = new Uint32Array(count + 1); for (let i = 0, e = 0; i < count; i++) { first[i] = e; e += ns[i * nf + nE]; first[i + 1] = e; }
    const from = new Int32Array(count).fill(-1), by = new Int32Array(count), queue = [0]; from[0] = 0;
    const viaKey = [];   // (a WeakMap's value lives as long as its key: looked at when all the rest has been)
    for (let q = 0; q < queue.length || viaKey.length; q++) { if (q === queue.length) { const [k, e] = viaKey.pop(), to = es[e * ef + eTo] / nf; if (from[to] < 0) { from[to] = k; by[to] = e; queue.push(to); } q--; continue; } const i = queue[q]; for (let e = first[i]; e < first[i + 1]; e++) { const t = types[es[e * ef + eT]]; if (t === 'weak') continue; const to = es[e * ef + eTo] / nf; if (t === 'internal' && /part of key|WeakMap/.test(str[es[e * ef + eN]] || '')) { const nm = str[ns[i * nf + nN]] || ''; if (!/^system \/ (Ephemeron|WeakMap)|table/i.test(nm)) viaKey.push([i, e]); continue; } if (from[to] < 0) { from[to] = i; by[to] = e; queue.push(to); } } }
    const ways = {}; let left = 0;
    for (let i = 0; i < count; i++) if (str[ns[i * nf + nN]] === 'LeftBehind' && from[i] >= 0) {
      left++; const w = []; for (let j = i; j !== 0 && w.length < 40; j = from[j]) { const e = by[j], t = types[es[e * ef + eT]], n = es[e * ef + eN]; w.push((t === 'element' || t === 'hidden' ? '[]' : '.' + str[n]) + '<' + (str[ns[from[j] * nf + nN]] || '').slice(0, 28)); }
      const k = w.reverse().filter(x => !/^\[\]<(\(|Array$)|children<|parent</.test(x)).slice(0, 14).join(' '); ways[k] = (ways[k] || 0) + 1;
    }
    // (and the biggest pieces of memory there are, with who keeps them)
    const nS = NF.indexOf('self_size'), big = {};
    for (let i = 0; i < count; i++) if (ns[i * nf + nS] > 3e5 && from[i] >= 0) { const w = []; for (let j = i; j !== 0 && w.length < 40; j = from[j]) { const e = by[j], t = types[es[e * ef + eT]], n = es[e * ef + eN]; w.push((t === 'element' || t === 'hidden' ? '[]' : '.' + str[n]) + '<' + (str[ns[from[j] * nf + nN]] || '').slice(0, 28)); } const k = w.reverse().filter(x => !/^\[\]<(\(|Array$)|children<|parent</.test(x)).slice(-9).join(' '); (big[k] = big[k] || [0, 0])[0] += ns[i * nf + nS]; big[k][1]++; }
    Object.entries(big).sort((x, y) => y[1][0] - x[1][0]).slice(0, Number(process.env.TOP) || 14).forEach(([k, [m, n]]) => console.log('big', Math.round(m / 104857.6) / 10 + ' MB in ' + n, k.slice(0, 500)));
    console.log('things of the trips still held:', left); Object.entries(ways).sort((a, b2) => b2[1] - a[1]).slice(0, Number(process.env.TOP) || 14).forEach(([k, v]) => console.log(v, k.slice(0, 700)));
  }
  await b.close(); process.exit(0);
});
