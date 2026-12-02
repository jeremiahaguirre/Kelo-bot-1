// Crowds and traffic for SECS seconds while Kelo strolls: people through solids / each other / Kelo; cars through
// solids, off the roads, into each other, into people or Kelo. Counts of distinct events, with examples.
const { open } = require('./lib');
const SECS = +(process.env.SECS || 120);
(async () => {
  const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
  const G = await open({ port: 8935, gfx: process.env.GFX || 'balanced' }); const { page, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; LA_TIME_SCALE = 0.5; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForFunction(() => laWorld && laWorld.crowd && laWorld.crowd.ready, null, { timeout: 120000 });
  log('crowd', await page.evaluate(() => laWorld.crowd.people.length), 'cars', await page.evaluate(() => laWorld.traffic.cars.length));
  // Kelo strolls (so people and cars meet him) while we sample
  await page.evaluate(() => { const a = LA_ACTIVITIES.find(x => x.key === 'stroll'); window.__stroll = (async () => { for (let i = 0; i < 6; i++) await a.run(laWorld); })(); });
  const res = await page.evaluate(SECS => new Promise(done => {
    const W = laWorld, O = LA_ORIGIN, ev = { personSolid: [], personPerson: [], personKelo: [], carSolid: [], carOffRoad: [], carCar: [], carPerson: [], carKelo: [] };
    const seen = new Set(), add = (k, key, info) => { if (seen.has(k + key)) return; seen.add(k + key); ev[k].push(info); };
    const solids = [];
    W.group.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let p = o; while (p) { if (p.userData && p.userData.laShared) return; if (p.name === 'la-traffic') return; p = p.parent; }
      const m = o.material; if (!m || m.visible === false || m.transparent || /ground|sea/.test(o.name || '')) return; solids.push(o); });
    const ray = new THREE.Raycaster(), v = new THREE.Vector3(), d = new THREE.Vector3();
    const hitBetween = (a, b, hs) => { const len = Math.hypot(b.x - a.x, b.z - a.z); if (len < 0.02) return null; d.set((b.x - a.x) / len, 0, (b.z - a.z) / len);
      for (const h of hs) { v.set(a.x, a.y + h, a.z); ray.set(v, d); ray.far = len; const hit = ray.intersectObjects(solids, false)[0]; if (hit) return hit; } return null; };
    const S = W.streets, RH = LA_ROAD_HALF + 0.6;
    const onRoad = p => S.hs.some(h => Math.abs(p.z - h.z) <= RH && p.x >= h.a - RH && p.x <= h.b + RH) || S.vs.some(s => Math.abs(p.x - s.x) <= RH && p.z >= s.a - RH && p.z <= s.b + RH);
    const prev = new Map(); let n = 0;
    const iv = setInterval(() => {
      n++;
      const people = W.crowd.people, kp = indoorTrip.pos ? { x: indoorTrip.pos.x - O.x, z: indoorTrip.pos.z - O.z } : null;
      people.forEach((p, i) => { const r = p.root.position, cur = { x: r.x, y: r.y, z: r.z }, pr = prev.get(p);
        if (pr && !p.fixed) { const hit = hitBetween(pr, cur, [0.6, 1.4]); if (hit) add('personSolid', i + '@' + Math.round(hit.point.x) + ',' + Math.round(hit.point.z), { i, at: [Math.round(hit.point.x - O.x), Math.round(hit.point.z - O.z)], mat: hit.object.material.color && hit.object.material.color.getHexString() }); }
        prev.set(p, cur);
        if (kp && laTrip.inLA && Math.hypot(r.x - kp.x, r.z - kp.z) < 0.55) add('personKelo', i + ':' + Math.floor(n / 8), { i, at: [Math.round(r.x), Math.round(r.z)] });
        for (let j = i + 1; j < people.length; j++) { const q = people[j].root.position; if (Math.hypot(r.x - q.x, r.z - q.z) < 0.45) add('personPerson', i + '-' + j + ':' + Math.floor(n / 8), { i, j, at: [Math.round(r.x), Math.round(r.z)] }); }
      });
      W.traffic.cars.forEach((c, i) => { const m = c.m.position, cur = { x: m.x, y: m.y, z: m.z }, pr = prev.get(c);
        if (pr) { const hit = hitBetween(pr, cur, [0.6]); if (hit) add('carSolid', i + '@' + Math.round(hit.point.x) + ',' + Math.round(hit.point.z), { i, at: [Math.round(hit.point.x - O.x), Math.round(hit.point.z - O.z)], mat: hit.object.material.color && hit.object.material.color.getHexString() }); }
        prev.set(c, cur);
        if (!onRoad(m)) add('carOffRoad', i + '@' + Math.round(m.x / 5) + ',' + Math.round(m.z / 5), { i, at: [Math.round(m.x), Math.round(m.z)] });
        const yaw = c.m.rotation.y, fx = Math.cos(yaw), fz = -Math.sin(yaw), L = c.len / 2, Wd = 1.1;
        const inCar = q => { const dx = q.x - m.x, dz = q.z - m.z, along = dx * fx + dz * fz, across = -dx * fz + dz * fx; return Math.abs(along) < L && Math.abs(across) < Wd; };
        W.traffic.cars.forEach((o, j) => { if (j <= i) return; const om = o.m.position; if (Math.hypot(om.x - m.x, om.z - m.z) < 2.2 || inCar(om)) add('carCar', i + '-' + j + ':' + Math.floor(n / 8), { i, j, at: [Math.round(m.x), Math.round(m.z)] }); });
        people.forEach((p, j) => { if (inCar(p.root.position)) add('carPerson', i + '-' + j + ':' + Math.floor(n / 8), { i, j, at: [Math.round(m.x), Math.round(m.z)] }); });
        if (kp && laTrip.inLA && inCar(kp)) add('carKelo', i + ':' + Math.floor(n / 8), { i, at: [Math.round(m.x), Math.round(m.z)] });
      });
      if (n >= SECS * 4) { clearInterval(iv); const out = {}; Object.entries(ev).forEach(([k, l]) => { out[k] = { n: l.length, eg: l.slice(0, 5) }; if (k === "personPerson") { const pp = {}; l.forEach(e => { const kk = e.i + "-" + e.j + "@" + e.at; pp[kk] = (pp[kk] || 0) + 1; }); out.pairs = pp; out.who = {}; new Set(l.flatMap(e => [e.i, e.j])).forEach(i => { const p = W.crowd.people[i]; out.who[i] = { fixed: !!p.fixed, idle: !!p.idleOnly, wait: +(p.wait || 0).toFixed(1), path: (p.path || []).length, at: [Math.round(p.root.position.x), Math.round(p.root.position.z)] }; }); } }); out.samples = n; out.moving = W.traffic.cars.map(c => Math.round(c.s)); done(out); }
    }, 250);
  }), SECS);
  log('result', JSON.stringify(res, null, 1));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
