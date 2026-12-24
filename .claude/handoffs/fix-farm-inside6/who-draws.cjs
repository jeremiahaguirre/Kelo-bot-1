// S=<scratch with farm.json> [LEVEL=high] [HOUR=11] node who-draws.cjs <_site> [_site2 ...]   Whose draws and triangles are in the picture (the sun's and lamps' shadows apart), at spots round the big barn: which part of a building costs what
const path = require('path'), fs = require('fs'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
async function one(site) {
  const srv = await serve(path.resolve(site)), save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), level = process.env.LEVEL || 'high';
  const { browser, page, errors } = await boot(srv, { level, nodraw: true, width: 960, height: 540, settle: 500, init: `(() => { const s = ${JSON.stringify(save)}; for (const k in s) if (k !== 'kelo-graphics') localStorage.setItem(k, s[k]); })()` });
  const out = await page.evaluate(async ([HOUR, ONLY]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; const iv = () => { state.isBusy = true; requestAnimationFrame(iv); }; iv();
    const F = farmState(), X = farm2State(); for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60;
    X.herd = []; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true);
    { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: HOUR, isNight: false }; }; }
    const b = farmBuildingRect('barn'), U = FARM_U, g = (p, h) => [p.x, getAnalyticalGroundHeight(p.x, p.z) + h * U, p.z], B = (x, z, h) => g({ x: b.x + x * U, z: b.z + z * U }, h), at = (x, d) => farmWorld(x, d);
    const E = { yard: [g(at(38, 16), 5), g(at(50, 40), 1.5)], south8: [B(6, 23, 2), B(0, 0, 2)], east12: [B(21, 0, 2), B(0, 0, 2)], far60: [B(30, 75, 4), B(0, 0, 2)], inside: [B(0, 13, 1.7), B(0, -10, 1.7)] };
    let V = E.yard; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    let T = null; const rb = renderer.renderBufferDirect; let shadow = 0; renderer.renderBufferDirect = function (cam, sc, geo, mat, o, group) {
      if (T) { let q = o, n = []; for (; q && q !== scene; q = q.parent) if (q.name) n.push(q.name); const c = geo.index ? geo.index.count : geo.attributes.position.count, k = (cam === camera ? '' : 'SHADOW ') + (n.slice(-2).reverse().join(' > ') || o.type), r = T[k] || (T[k] = [0, 0]); r[0]++; r[1] += (group ? Math.min(group.count, c) : c) / 3 * (o.isInstancedMesh ? o.count : 1); }
      return rb.apply(this, arguments); };
    const res = {}, rw = renderWorld; let last = null; renderWorld = function () { const s = performance.now(); T = {}; try { return rw.apply(this, arguments); } finally { last = T; T = null; } };
    for (let i = 0; i < 60 && !(typeof farmIn !== 'undefined' && farmIn.group && farmBuildingMeshes.stalls.userData.glb); i++) { V = E.inside; await wait(200); farmRenderBuildings(); if (typeof farmIn === 'undefined' && i > 15) break; }
    for (const k in E) { if (ONLY && !ONLY.split(',').includes(k)) continue; V = E[k]; await wait(k === 'inside' ? 6000 : 7000); const P = last, sum = f => Object.entries(P).filter(f).reduce((a, [, v]) => [a[0] + v[0], a[1] + Math.round(v[1])], [0, 0]); res[k] = { picture: sum(([q]) => !/^SHADOW/.test(q)), shadow: sum(([q]) => /^SHADOW/.test(q)), farm: Object.entries(P).sort((a, c) => c[1][1] - a[1][1]).slice(0, 900).map(([q, v]) => `${q} ${v[0]}/${Math.round(v[1])}`) }; }
    return res;
  }, [+(process.env.HOUR || 11), process.env.VIEWS || '']);
  const L = [site]; for (const k in out) L.push(`${k}: picture ${out[k].picture.join('/')} shadow ${out[k].shadow.join('/')}\n     ${out[k].farm.join('\n     ')}`); console.log(L.join('\n'), '\npage errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close();
}
Promise.all(process.argv.slice(2).map(one)).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
