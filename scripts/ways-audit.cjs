// Plans a walk from his front door to every place he can be sent on foot, and indoors from each floor's landing to
// every machine; lists the ones with no way, a way through deep water or over ice he doesn't trust, or a long detour.
//   npm run build:site && node scripts/ways-audit.cjs [out.json]     (SITE=<_site> to look at another build; BUILDS=200 spots; DRY=1 the lake not frozen)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'js'), ROOT = process.env.SITE || path.join(__dirname, '..', '_site');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const literals = [];
for (const f of fs.readdirSync(SRC)) {
  if (!/\.js$/.test(f) || /^la(?!nd)/.test(f)) continue;
  fs.readFileSync(path.join(SRC, f), 'utf8').split('\n').forEach((l, i) => {
    for (const m of l.matchAll(/(?:targetPos = |walkThere\(|assemblyWalkTo\(|walkTo\()\{ x: (-?[\d.]+), z: (-?[\d.]+) \}/g)) literals.push({ name: `${f}:${i + 1}`, x: +m[1], z: +m[2] });
  });
}
async function audit({ literals, builds, dry }) {
  if (dry) lakeFrozen = () => false;
  decideNextAction = async () => {};
  const r1 = v => Math.round(v * 10) / 10, home = { x: -9.5, z: -8.5 };
  const list = literals.map(l => ({ kind: 'walk', ...l }));
  const add = (kind, name, p) => { if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) list.push({ kind, name, x: p.x, z: p.z }); };
  Object.entries(TOWN_LOCATIONS).forEach(([k, p]) => add('place', k, p));
  GOAL_SPOTS.forEach(s => add('place', s.place, s));
  Object.entries(UPGRADE_ANCHORS).forEach(([k, p]) => add('place', 'upgrade ' + k, p));
  Object.entries(PASTIME_SPOTS).forEach(([k, p]) => add('place', 'pastime ' + k, p));
  Object.entries(MAP_LAYOUT).forEach(([k, p]) => add('place', 'map ' + k, p));
  add('place', 'museum door', MUSEUM_DOOR); add('place', 'pit edge', PIT_EDGE); add('place', 'printer', PRINTER_STAND);
  const deep = (o, name, n = 0) => { if (!o || typeof o !== 'object' || n > 3) return; if (Number.isFinite(o.x) && Number.isFinite(o.z)) add('site', name, o); else Object.entries(o).forEach(([k, v]) => deep(v, `${name}.${k}`, n + 1)); };
  deep(SITE, 'SITE');
  (state.vehicles || []).forEach(v => { try { add('vehicle', v.name, boardingSpot(v)); } catch (e) { /* none */ } });
  (state.digSites || []).forEach((d, i) => add('dig', 'dig ' + i, { x: d.x - 0.9, z: d.z }));
  // Builds: each kit at the spot the game picks for it, every place he stands for it
  const site0 = (state.buildProjects || []).slice(), kits = Object.entries(BOM_TEMPLATES);
  const stands = (key, bom, s) => {
    const seen = new Set();
    [...bom.subs.map(q => q.stand || [0, 1.2]), [0.8, 1.8]].forEach(m => { if (seen.has(m + '')) return; seen.add(m + ''); const w = typeof buildStandAt === 'function' ? buildStandAt(s, m[0], m[1]) : buildSiteToWorld(s, m[0], m[1]); list.push({ kind: 'build', name: `${key} at ${r1(s.x)},${r1(s.z)} stand ${m}`, x: w.x, z: w.z, spot: `${key} ${r1(s.x)},${r1(s.z)}` }); });
  };
  const spotKits = kits.filter(([, t]) => t.site === 'spot');
  kits.filter(([, t]) => t.site !== 'spot' && t.site !== 'bench' && t.site !== 'tree').forEach(([k, t]) => { const s = ASSEMBLY_SITES[t.site]; if (s) stands(k, t, s); });
  let pickMs = 0;
  for (let i = 0; i < builds; i++) { const [k, t] = spotKits[i % spotKits.length], p = { id: 'audit' + i, name: t.name, bom: { ...t, templateKey: k }, status: 'planned' }; const a = performance.now(); const s = siteFor(p); pickMs = Math.max(pickMs, performance.now() - a); if (!s.inWorkshop) stands(k, t, s); }
  for (let i = 0; i < builds; i++) { const plan = BUILD_PLANS[i % BUILD_PLANS.length]; if (plan.mega) continue; const a = performance.now(), s = buildSpot(plan); pickMs = Math.max(pickMs, performance.now() - a); list.push({ kind: 'project', name: `${plan.key} at ${r1(s.x)},${r1(s.z)}`, x: s.x - (plan.r || 0) - 1.3, z: s.z, spot: `${plan.key} ${s.x},${s.z}` }); }
  state.buildProjects = site0;
  const start = walkGoalFor(home, home), out = [];
  let slow = 0;
  for (const it of list) {
    if (it.x < WORLD_EXTENT.minX || it.x > WORLD_EXTENT.maxX || it.z < WORLD_EXTENT.minZ || it.z > WORLD_EXTENT.maxZ) continue;
    walkGoalCache.goal = null;
    const goal = walkGoalFor(it, start), a = performance.now(), way = findPath(start, goal), ms = performance.now() - a, shut = currentPathPartial;
    slow = Math.max(slow, ms);
    let len = 0, wet = -9, ice = null, last = start;
    for (const q of way) {
      const d = Math.hypot(q.x - last.x, q.z - last.z), n = Math.max(1, Math.ceil(d / 0.4));
      for (let k = 1; k <= n; k++) { const p = { x: last.x + (q.x - last.x) * k / n, z: last.z + (q.z - last.z) * k / n }, w = waterDepthAt(p); if (w > wet) wet = w; if (!ice && w >= 0.12 && !(farmSite() && farmInSite(p.x, p.z))) ice = [r1(p.x), r1(p.z)]; }
      len += d; last = q;
    }
    const straight = Math.hypot(goal.x - start.x, goal.z - start.z), off = Math.hypot(goal.x - it.x, goal.z - it.z);
    out.push({ ...it, x: r1(it.x), z: r1(it.z), straight: r1(straight), len: r1(len), ratio: r1(len / Math.max(1, straight)), shut, end: [r1(last.x), r1(last.z)], left: r1(Math.hypot(last.x - goal.x, last.z - goal.z)), wet: r1(wet), ice, off: r1(off), ms: Math.round(ms) });
    if (out.length % 20 === 0) await new Promise(r => setTimeout(r));
  }
  // Indoors: from where he comes onto each floor to every machine on it
  const inside = [];
  const look = (where, site, from, to, name) => {
    const k = siteScale(site) || 1, rooms = site.bodyRoom || INDOOR_BODY_ROOM.map(r => r / k);
    let route = null, room = null;
    for (const r of rooms) { route = routeInsideWith(site, from, to, r); if (route) { room = r1(r * k * 10) / 10; break; } }
    let len = 0, l = from; for (const q of route || []) { len += Math.hypot(q.x - l.x, q.z - l.z); l = q; }
    const straight = Math.hypot(to.x - from.x, to.z - from.z);
    // (the shortest there is, over a fine grid round the same things with the same room: is it the way or the floor's layout?)
    let best = null;
    if (route && len > straight * 2.5) {
      const C = 0.06, m = 6 + straight, x0 = Math.min(from.x, to.x) - m, z0 = Math.min(from.z, to.z) - m, W = Math.ceil((Math.abs(from.x - to.x) + 2 * m) / C), H = Math.ceil((Math.abs(from.z - to.z) + 2 * m) / C);
      const r0 = rooms[rooms.findIndex(r => r1(r * k * 10) / 10 === room)], cs = site.obstacles().map(c => { const n = Math.min(Math.hypot(from.x - c.x, from.z - c.z), Math.hypot(to.x - c.x, to.z - c.z)); return { x: c.x, z: c.z, r: n > c.r ? Math.min(c.r + r0, n - 0.02) - 0.06 : 0 }; });
      const at = (x, z) => Math.round((z - z0) / C) * W + Math.round((x - x0) / C), g = new Float32Array(W * H).fill(Infinity), shut = new Uint8Array(W * H), q = [[]];
      for (const c of cs) for (let z = Math.max(0, Math.floor((c.z - c.r - z0) / C)); z < Math.min(H, (c.z + c.r - z0) / C + 1); z++) for (let x = Math.max(0, Math.floor((c.x - c.r - x0) / C)); x < Math.min(W, (c.x + c.r - x0) / C + 1); x++) if (Math.hypot(x0 + x * C - c.x, z0 + z * C - c.z) < c.r) shut[z * W + x] = 1;
      const a = at(from.x, from.z), b = at(to.x, to.z); g[a] = 0; q[0].push(a);   // (buckets of a cell)
      for (let i = 0; i < q.length && g[b] === Infinity; i++) for (const u of q[i] || []) { if (g[u] < i * C - 1e-4) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = u % W + dx, z = (u / W | 0) + dz, v = z * W + x; if (x < 0 || z < 0 || x >= W || z >= H || shut[v]) continue; const d = g[u] + C * Math.hypot(dx, dz); if (d < g[v] - 1e-4) { g[v] = d; const n = Math.max(i, Math.floor(d / C)); (q[n] = q[n] || []).push(v); } } }
      best = r1(g[b]);
    }
    inside.push({ best, where, name, shut: !route, room, straight: r1(straight), len: r1(len), ratio: r1(len / Math.max(1, straight)) });
  };
  const err = [];
  const guard = (n, f) => { try { f(); } catch (e) { err.push(`${n}: ${e.message}`); } };
  guard('workshop', () => {
    if (!wsGroup) buildWorkshop3D();
    const site = workshopSite(), f0 = workshopTrip.floor;
    for (const f of [1, 2, 3]) {
      workshopTrip.floor = f;
      const from = f === 1 ? site.walkIn[site.walkIn.length - 1] : wsStairEntry(f);
      workshopMachinesOn(f).forEach(d => look(`Workshop ${f}`, site, from, machineStand(d), d.key));
    }
    workshopTrip.floor = f0;
  });
  guard('north', () => {
    const site = northBuildingSite(), f0 = wnJobTrip.floor;
    for (const f of NORTH_BUILDING.floors.map((_, i) => i + 1)) {
      wnJobTrip.floor = f;
      const from = f === 1 ? site.walkIn[site.walkIn.length - 1] : northStairGeom().door;
      Object.values(WORKSHOP_MACHINES).filter(d => d.building === 'north' && d.at && (d.floor || 1) === f).forEach(d => look(`North ${f}`, site, from, machineStand(d), d.key));
    }
    wnJobTrip.floor = f0;
  });
  guard('hall', () => { const site = garageHallSite(); garageHallMachineKeys().forEach(d => look('Garage hall', site, site.walkIn[site.walkIn.length - 1], machineStand(typeof d === 'string' ? WORKSHOP_MACHINES[d] : d), d.key || d)); });
  guard('storehouse', () => { const site = basementSite('storehouse'), from = site.walkIn[site.walkIn.length - 1]; look('Storehouse', site, from, site.kioskStand, 'kiosk'); look('Storehouse', site, from, site.pickupStand, 'pick-up'); });
  guard('museum', () => { const site = basementSite('museum'), from = site.walkIn[site.walkIn.length - 1]; MUSEUM_PLINTHS.forEach((p, i) => { const d = Math.hypot(p.x, p.z) || 1; look('Museum', site, from, { x: p.x - p.x / d * 1.1, z: p.z - p.z / d * 1.1 }, 'plinth ' + i); }); });
  return { out, inside, err, frozen: lakeFrozen(), slow: Math.round(slow), pickMs: Math.round(pickMs), farm: Boolean(farmSite()) };
}
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
server.listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 240, height: 160 } }), errs = [];
  const c = await p.context().newCDPSession(p); await c.send('Network.setCacheDisabled', { cacheDisabled: true });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'load' }); await p.waitForTimeout(12000);
  await p.evaluate(() => { renderer.render = () => {}; });
  const R = await p.evaluate(audit, { literals, builds: Number(process.env.BUILDS || 60), dry: process.env.DRY === '1' });
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(R));
  const bad = R.out.filter(o => o.shut || o.wet > 0.75 || o.ice || (o.ratio > 2 && o.len - o.straight > 15));
  const builds = R.out.filter(o => o.spot), badSpots = new Set(bad.filter(o => o.spot).map(o => o.spot));
  console.log(`outdoors ${R.out.length} walks, bad ${bad.length}; build spots ${new Set(builds.map(o => o.spot)).size}, bad ${badSpots.size}; lake frozen ${R.frozen}; farm ${R.farm}; slowest plan ${R.slow} ms, slowest spot ${R.pickMs} ms`);
  const rank = o => (o.shut ? 1000 + o.left : 0) + (o.ice || o.wet > 0.75 ? 500 + o.wet * 10 : 0) + o.ratio;
  bad.sort((x, y) => rank(y) - rank(x)).slice(0, Number(process.env.TOP || 45)).forEach(o => console.log(`${o.shut ? `NO WAY (${o.left} u short)` : o.ratio > 2 ? 'DETOUR' : 'WATER'} ${o.kind} ${o.name} (${o.x}, ${o.z}): ${o.len} u for ${o.straight}, deepest ${o.wet}, first ice ${o.ice}`));
  const badIn = R.inside.filter(o => o.shut || o.ratio > 2.5 || o.room === 0);
  console.log(`indoors ${R.inside.length} walks, bad ${badIn.length}, errors ${JSON.stringify(R.err)}`);
  badIn.forEach(o => console.log(`${o.shut ? 'NO WAY' : o.room === 0 ? 'SQUEEZE' : 'DETOUR'} ${o.where} ${o.name}: ${o.len} u for ${o.straight}, the shortest there is ${o.best}`));
  console.log(`page errors ${errs.length} ${errs.slice(0, 2)}`);
  await b.close(); server.close(); process.exit(errs.length ? 1 : 0);
});
