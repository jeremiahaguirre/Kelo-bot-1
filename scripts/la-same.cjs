// Is the LA that two builds make the same one, thing for thing? The second is made with frames in between as well (as on the trip).
//   node scripts/la-same.cjs <siteOld> <siteNew> [high|fast]      OLD=1: the old one against itself made with frames in between
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const LEVEL = process.argv[4] || 'high', out = [];
  for (const [d, inSteps] of [[process.argv[2], false], ...(process.env.OLD ? [[process.argv[2], true]] : [[process.argv[3], false], [process.argv[3], true]])]) out.push((async () => {
    const srv = await serve(path.resolve(d)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 4000 });
    const warns = []; page.on('console', m => { if (/LA (build|shop|beach|rooms|interiors)/.test(m.text())) warns.push(m.text().slice(0, 160)); });
    const r = await page.evaluate(async inSteps => {
      decideNextAction = async () => {}; await ensureLaLoaded(); await new Promise(q => setTimeout(q, 8000));
      let s = 99; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
      const own = Math.random, steps = laBuildWorldSteps(); let r, W = null, n = 0;
      laTrip.building = laModelGate.shut = true;   // (as js/latrip.js laSceneEnterFrames: models that arrive meanwhile wait)
      do { Math.random = rnd; try { r = steps.next(); } finally { Math.random = own; } if (!W) W = r.value; n++; if (inSteps) await new Promise(q => setTimeout(q, 0)); } while (!r.done);
      laTrip.building = false; W.group.updateMatrixWorld(true);
      const lines = [];
      W.group.traverse(o => {
        let h = 0, v = 0; const g = o.geometry, e = o.matrixWorld.elements;
        if (g && g.attributes.position) { const a = g.attributes.position.array; v = a.length / 3; for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 1000)) | 0; }
        if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count * 16; i++) h = (h * 31 + Math.round(a[i] * 1000)) | 0; }
        const m = [].concat(o.material || []).map(m => m.type + (m.color ? m.color.getHexString() : '') + (m.roughness || '') + Boolean(m.map)).join('+');
        lines.push([o.type, o.name, v, h, o.castShadow, o.receiveShadow, o.visible, m, Array.from(e, x => x.toFixed(2)).join()].join('|'));
      });
      const plain = JSON.stringify({ keys: Object.keys(W), done: W.done, places: W.places, shops: Object.fromEntries(Object.entries(W.shops).map(([k, q]) => [k, [q.name, q.door, (q.catalog || []).length]])), ticks: W.ticks.length, cars: W.traffic.cars.length, acts: LA_ACTIVITIES.map(a => a.key) }, (k, v) => (v && v.isObject3D ? 'object' : typeof v === 'number' ? +v.toFixed(4) : v));
      return { n, lines, plain };
    }, inSteps);
    await browser.close(); srv.close(); return { ...r, errors: errors.length, warns };
  })());
  const [A, B, C] = await Promise.all(out);
  for (const [n, X] of process.env.OLD ? [['old, in frames', B]] : [['new, in one go', B], ['new, in frames', C]]) {
    const count = L => { const m = new Map(); L.forEach(l => m.set(l, (m.get(l) || 0) + 1)); return m; }, a = count(A.lines), b = count(X.lines), gone = [], more = [];
    a.forEach((k, l) => { if ((b.get(l) || 0) < k) gone.push(l); }); b.forEach((k, l) => { if ((a.get(l) || 0) < k) more.push(l); });
    console.log(`${n}: things ${A.lines.length} -> ${X.lines.length}, same order ${A.lines.join('\n') === X.lines.join('\n')}, missing ${gone.length}, extra ${more.length}, places shops traffic the same ${A.plain === X.plain}, steps ${A.n} -> ${X.n}, page errors ${A.errors} ${X.errors}, warnings ${A.warns.concat(X.warns).join(' / ') || 'none'}`);
    gone.slice(0, 4).forEach(l => console.log('  -', l.slice(0, 200))); more.slice(0, 4).forEach(l => console.log('  +', l.slice(0, 200)));
  }
})().catch(e => { console.error(e); process.exit(1); });
