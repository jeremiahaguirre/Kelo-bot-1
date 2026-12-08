// Every LA activity once; every scripted walk segment is recorded and checked afterwards with rays at knee,
// waist and chest height (and 0.3 to each side) against the LA world's solid meshes: a hit = a walk-through.
const { open } = require('./lib');
(async () => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const G = await open({ port: 8917 });
  const { page, errors } = G;
  // (LA's scripts load on demand on newer branches)
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => {
    laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.15; walletEarn(50000, 'test', 'test money'); laLife = async () => {};
    window.__segs = [];
    const orig = tripWalk;
    tripWalk = function (points, speed) {
      if (laTrip.inLA && indoorTrip.pos) { let a = { ...indoorTrip.pos }; points.forEach(p => { window.__segs.push({ a, b: { ...p }, act: window.__act }); a = { ...p }; }); }
      return orig.apply(this, arguments);
    };
  });
  log('teleport', await page.evaluate(() => laTripTeleport()));
  await page.waitForTimeout(3000);
  let keys = await page.evaluate(() => LA_ACTIVITIES.map(a => a.key));
  if (process.env.ACTS) keys = keys.filter(k => process.env.ACTS.split(',').includes(k));
  log('activities', keys.join(' '));
  for (const k of keys) {
    const r = await page.evaluate(async k => { window.__act = k; const a = LA_ACTIVITIES.find(x => x.key === k); const t = Date.now(); try { await a.run(laWorld); return { ok: true, s: (Date.now() - t) / 1000 }; } catch (e) { return { ok: false, err: String(e && e.message) }; } }, k).catch(e => ({ ok: false, err: e.message }));
    log(k, JSON.stringify(r), 'carry', await page.evaluate(() => Boolean(carriedObject)));
  }
  const res = await page.evaluate(() => {
    const W = laWorld, solids = [];
    W.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let p = o; while (p) { if (p.userData && p.userData.laShared) return; if (p.name === 'la-traffic') return; p = p.parent; }
      const m = o.material; if (!m || m.visible === false || m.transparent || /ground|sea/.test(o.name || '')) return; solids.push(o); });
    const ray = new THREE.Raycaster(), hits = [], v = new THREE.Vector3(), d = new THREE.Vector3();
    window.__segs.forEach(sg => {
      const len = Math.hypot(sg.b.x - sg.a.x, sg.b.z - sg.a.z); if (len < 0.05) return;
      d.set((sg.b.x - sg.a.x) / len, 0, (sg.b.z - sg.a.z) / len);
      const side = new THREE.Vector3(-d.z, 0, d.x);
      for (const h of [0.5, 1.0, 1.5]) for (const off of [-0.3, 0, 0.3]) {
        v.set(sg.a.x, Math.max(sg.a.y, sg.b.y) + h, sg.a.z).addScaledVector(side, off);
        ray.set(v, d); ray.far = len;
        const hit = ray.intersectObjects(solids, false)[0];
        if (hit) { hits.push({ act: sg.act, at: [Math.round(hit.point.x - LA_ORIGIN.x), Math.round(hit.point.z - LA_ORIGIN.z)], h, mat: hit.object.material.color && hit.object.material.color.getHexString(), chain: (() => { const c = []; let q = hit.object; while (q && q !== W.group) { c.push((q.name || q.type) + (q.userData.laKeep ? '*' : '')); q = q.parent; } return c.slice(0, 5).join('<'); })(), y: +Math.max(sg.a.y, sg.b.y).toFixed(2), seg: [sg.a, sg.b].map(p => [+(p.x - LA_ORIGIN.x).toFixed(1), +(p.z - LA_ORIGIN.z).toFixed(1)]) }); return; }
      }
    });
    return { segs: window.__segs.length, solids: solids.length, hits };
  });
  log('segments', res.segs, 'solids', res.solids, 'walk-throughs', res.hits.length);
  const by = {}; res.hits.forEach(h => { (by[h.act] = by[h.act] || []).push(h); });
  Object.entries(by).forEach(([k, l]) => log('  ', k, l.length, JSON.stringify(l.slice(0, 6))));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
