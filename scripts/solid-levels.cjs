// Which solid things stand at one graphics level and not at another (BUG-401: the islet's red buoy held the rowboat on High, the checks played on Low).
//   node scripts/solid-levels.cjs --site _site --prep farm|la|'' --level high [--late 1] --out high.json      (one build at one level, read off the running game)
//   node scripts/solid-levels.cjs --compare low.json high.json                                    (what stands in the one and not in the other, both ways)
// --late 1: as late in the game: every landmark built, the quarry at work, the premiere and the convertible in LA.
// What is drawn and solid (the rule of js/solid.js, put into builds that have none) as cells of 0.25 x 0.5 x 0.25 along its triangles, and the game's own
// list worldObstacles. By cells, not by name: a shape of more parts on High is no other thing.
const fs = require('fs'), path = require('path'), C = [0.25, 0.5, 0.25];
if (process.argv[2] === '--compare') {
  const [a, b] = process.argv.slice(3, 5).map(f => JSON.parse(fs.readFileSync(f))), un = o => { const f = Buffer.from(o.cells, 'base64'); return new Float64Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); };
  const K = (x, y, z) => ((x + 40000) * 2000 + (y + 1000)) * 80000 + (z + 40000), back = k => { const z = k % 80000, r = (k - z) / 80000, y = r % 2000; return [(r - y) / 2000 - 40000, y - 1000, z - 40000]; };
  const side = (p, q, title) => {
    const P = un(p), Q = new Set(), Qh = new Set(); { const F = un(q); for (let i = 0; i < F.length; i += 2) (q.owners[F[i + 1]].shown ? Q : Qh).add(F[i]); }
    const T = new Map();
    for (let i = 0; i < P.length; i += 2) { const o = p.owners[P[i + 1]]; if (!o.shown) continue; const [x, y, z] = back(P[i]); let there = false, hid = false;
      for (let u = -1; u < 2 && !there; u++) for (let v = -1; v < 2 && !there; v++) for (let w = -1; w < 2; w++) { const k = K(x + u, y + v, z + w); if (Q.has(k)) { there = true; break; } if (Qh.has(k)) hid = true; }
      if (there) continue; let t = T.get(P[i + 1]); if (!t) T.set(P[i + 1], t = { o, n: 0, hid: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] }); t.n++; if (hid) t.hid++;
      [x, y, z].forEach((c, j) => { t.b[j] = Math.min(t.b[j], c * C[j]); t.b[j + 3] = Math.max(t.b[j + 3], (c + 1) * C[j]); }); }
    const G = new Map(); for (const t of T.values()) { const c = [(t.b[0] + t.b[3]) / 2, (t.b[2] + t.b[5]) / 2], k = t.o.path; if (!G.has(k)) G.set(k, []); G.get(k).push({ ...t, c, low: +(t.b[1] - (t.o.g || 0)).toFixed(1), high: +(t.b[4] - (t.o.g || 0)).toFixed(1) }); }
    const rows = [...G].map(([k, l]) => ({ k, l, n: l.reduce((s, t) => s + t.n, 0) })).sort((x, y) => y.n - x.n); console.log(`\n## ${title}: ${T.size} things, ${rows.length} names`);
    for (const r of rows.slice(0, +process.env.TOP || 80)) console.log(`${r.k} x${r.l.length}, ${r.n} cells${r.l.some(t => t.hid) ? ' (some only hidden there)' : ''}: ` + r.l.sort((x, y) => y.n - x.n).slice(0, +process.env.EACH || 6).map(t => `(${t.c[0].toFixed(1)}, ${t.c[1].toFixed(1)}) ${(t.b[3] - t.b[0]).toFixed(1)}x${(t.b[5] - t.b[2]).toFixed(1)}, ${t.low}..${t.high} over the ground`).join('; '));
    const ob = p.obstacles.filter(o => !q.obstacles.some(w => Math.hypot(w.x - o.x, w.z - o.z) < 0.2 && Math.abs((w.r || w.hx || 0) - (o.r || o.hx || 0)) < 0.2)); console.log(`worldObstacles only here: ${ob.length} of ${p.obstacles.length}`); ob.slice(0, 40).forEach(o => console.log('  ' + JSON.stringify(o)));
  };
  side(b, a, `in ${b.level} and not in ${a.level}`); side(a, b, `in ${a.level} and not in ${b.level}`);
} else (async () => {
  const A = { level: 'high', site: '_site', prep: 'farm', day: '200' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
  const { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { open } = require('./all-jobs.cjs'), t0 = Date.now();
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'solid.js'), 'utf8'), upto = src.slice(src.indexOf('const SOLID = {'), src.indexOf('function solidSame(')), there = src.match(/^function solidThere.*$/m)[0];
  const srv = await serve(path.resolve(A.site)), b = await chromium.launch(), page = await open(`http://127.0.0.1:${srv.address().port}`, b, { day: +A.day, hour: 9, prep: A.prep, level: A.level });
  const r = await page.evaluate(async ({ rule, level, late }) => {
    const { solidThing, solidThere, SOLID_COPIES, SOLID } = (0, eval)('(() => {' + rule + '\nreturn { solidThing, solidThere, SOLID_COPIES, SOLID }; })()');
    if (late) { const lt = globalThis.keloLongTermApi.liveLongTerm(localStorage), ng = globalThis.keloNextGenApi.liveNextGen(localStorage); lt.megaCompleted = globalThis.keloLongTermApi.MEGA_PROJECTS.map(p => p.id); lt.masterworks = 1; lt.laGigs = 1; lt.laFilms = lt.laFilms && lt.laFilms.length ? lt.laFilms : ['A film']; ng.premiereAttended = ng.convertibleUnlocked = ng.secondPet = true; if (state.quarry) state.quarry.stage = Math.max(5, state.quarry.stage || 0); }
    const K = window.__clock; for (let i = 0; i < 450; i++) await K.go(1000 / 30); scene.updateMatrixWorld(true);
    const owners = [], cells = new Map(), M = new THREE.Matrix4(), B = new THREE.Box3(), V = [0, 1, 2].map(() => new THREE.Vector3()), names = o => { const p = []; for (let q = o; q && q !== scene && p.length < 4; q = q.parent) p.push(q.name || q.userData.vehicleId || q.userData.kind || (q === o ? (o.geometry.type + '#' + ((Array.isArray(o.material) ? o.material[0] : o.material).color || { getHexString: () => '?' }).getHexString()) : '-')); return p.join(' < '); };
    const put = (o, m, shown) => { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); B.copy(g.boundingBox).applyMatrix4(m); const w = B.max.x - B.min.x, d = B.max.z - B.min.z;
      if (![w, d, B.min.y].every(Number.isFinite) || ((w > SOLID.WIDE || d > SOLID.WIDE) && !o.userData.solidWide) || (/Plane|Circle|Shape/.test(g.type) && w > 12 && d > 6)) return;
      const cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2, id = owners.length; let gy = 0; try { gy = Math.max(getAnalyticalGroundHeight(cx, cz), WATER_LEVEL); } catch (e) {} if (typeof laTrip !== 'undefined' && laTrip.phase === 'la') gy = 0; owners.push({ path: names(o), shown, g: +gy.toFixed(2) });
      const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, r0 = g.drawRange.start, r1 = Math.min(n, r0 + g.drawRange.count);
      for (let i = r0; i + 2 < r1; i += 3) { for (let k = 0; k < 3; k++) V[k].fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m); const [p, q, s] = V, e = Math.max(p.distanceTo(q), p.distanceTo(s), q.distanceTo(s)), N = Math.min(200, Math.max(1, Math.ceil(e / 0.2)));
        for (let u = 0; u <= N; u++) for (let v = 0; v <= N - u; v++) { const a = u / N, c = v / N, h = 1 - a - c, k = ((Math.floor((p.x * h + q.x * a + s.x * c) / 0.25) + 40000) * 2000 + Math.floor((p.y * h + q.y * a + s.y * c) / 0.5) + 1000) * 80000 + Math.floor((p.z * h + q.z * a + s.z * c) / 0.25) + 40000; const was = cells.get(k); if (was === undefined || (shown && !owners[was].shown)) cells.set(k, id); } } };
    const st = [[scene, true]]; while (st.length) { const [o, up] = st.pop(), shown = up && solidThere(o); if (SOLID_COPIES.has(o.name) || o === keloGroup) continue;
      if (o.isMesh && solidThing(o)) { if (!o.isInstancedMesh) put(o, o.matrixWorld, shown); else if (o.count <= SOLID.COPIES) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); put(o, M.premultiply(o.matrixWorld), shown); } } for (const c of o.children) st.push([c, shown]); }
    const F = new Float64Array(cells.size * 2); let i = 0; for (const [k, v] of cells) { F[i++] = k; F[i++] = v; } const u8 = new Uint8Array(F.buffer); let s = ''; for (let j = 0; j < u8.length; j += 32766) s += btoa(String.fromCharCode(...u8.subarray(j, j + 32766)));
    const flat = o => { const q = {}; for (const k in o) if (typeof o[k] === 'number' || typeof o[k] === 'string' || o[k] === true) q[k] = typeof o[k] === 'number' ? +o[k].toFixed(2) : o[k]; return q; };
    return { level: graphicsLevel, asked: level, owners, cells: s, obstacles: worldObstacles.map(flat) };
  }, { rule: upto + '\n' + there, level: A.level, late: Boolean(A.late) });
  fs.writeFileSync(A.out, JSON.stringify(r)); console.log(`${A.out}: level ${r.level} (asked ${r.asked}), ${r.owners.length} solid things, ${r.obstacles.length} obstacles, ${page.errs.length} errors ${page.errs[0] || ''}, ${Math.round((Date.now() - t0) / 1000)} s`); await b.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
