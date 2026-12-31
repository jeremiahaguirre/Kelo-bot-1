// What is drawn, triangle by triangle's owner, from fixed eyes in two built sites: node tri.cjs <live _site> <ours _site> <town|lot> [high|balanced|fast] [rows 14]
// One frame each, everything loaded; main: the picture (and the mirrors), shadow: the shadow map. An owner: the thing right under the scene, in LA the one under LA's group, with its own names below it.
const path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs'), [A, B, WHERE = 'town', LEVEL = 'high', ROWS = '14'] = process.argv.slice(2);
async function one(site) {
  const srv = await serve(path.resolve(site)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 15000, width: 640, height: 400 });
  const r = await page.evaluate(async where => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; let E;
    ensureCalendar().startDayOfYear += 180 - worldNow().dayOfYear; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; };
    if (where === 'town') E = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2, y = getAnalyticalGroundHeight(65, -4); return [new THREE.Vector3(65 - Math.cos(a) * 9, y + 5, -4 - Math.sin(a) * 9), new THREE.Vector3(65 + Math.cos(a) * 6, y + 1, -4 + Math.sin(a) * 6)]; });
    else { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); laShowLayers(true); laTrip.phase = 'la'; await wait(3000);
      const p = q => new THREE.Vector3(LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]); E = [[p([-31, -61, 4]), p([-41, -82, 2])]]; }
    let e = E[0]; exploreCameraUpdate = () => { camera.position.copy(e[0]); controls.target.copy(e[1]); camera.lookAt(e[1]); camera.updateMatrixWorld(); return true; };
    const LAG = typeof laWorld !== 'undefined' && laWorld ? laWorld.group : null, out = { main: {}, shadow: {} }; let on = false; const rb = renderer.renderBufferDirect, sm = renderer.shadowMap, sr = sm.render; let sh = false; sm.render = function () { sh = true; try { return sr.apply(this, arguments); } finally { sh = false; } };
    renderer.renderBufferDirect = function (c, s, g, m, o) { const n = renderer.info.render.triangles; rb.apply(this, arguments); if (!on) return; const d = renderer.info.render.triangles - n; let t = o, u = o; while (t.parent && t.parent !== scene && t.parent !== LAG) { u = t; t = t.parent; } const k = (t.name || t.userData.kind || t.type) + (u !== t ? ' > ' + (u.name || u.userData.buildingModel || u.type) : '') + (o !== u ? ' > ' + (o.name || o.type) : ''); const T = out[sh ? 'shadow' : 'main'], q = T[k] = T[k] || [0, 0]; q[0] += d; q[1]++; };
    for (e of E) { await wait(where === 'town' ? 9000 : 25000); on = true; const f = renderer.info.render.frame; renderer.shadowMap.needsUpdate = true; renderWorld(); on = false; }
    return out; }, WHERE);
  await browser.close(); srv.close(); return { ...r, errors: errors.length };
}
(async () => { const [a, b] = [await one(A), await one(B)]; for (const w of ['main', 'shadow']) { const s = o => Object.values(o).reduce((q, v) => [q[0] + v[0], q[1] + v[1]], [0, 0]), x = s(a[w]), y = s(b[w]); console.log(`== ${WHERE} ${LEVEL} ${w}: triangles ${x[0]} -> ${y[0]} (${((y[0] / x[0] - 1) * 100).toFixed(1)} %), draws ${x[1]} -> ${y[1]}`);
  // (by the first two names)
  const G = o => { const q = {}; for (const k in o) { const n = k.split(' > ').slice(0, 2).join(' > ').replace(/[-_ ]?\d+/g, '#'); (q[n] = q[n] || [0, 0]); q[n][0] += o[k][0]; q[n][1] += o[k][1]; } return q; }, P = G(a[w]), Q = G(b[w]);
  [...new Set([...Object.keys(P), ...Object.keys(Q)])].map(k => [k, P[k] || [0, 0], Q[k] || [0, 0]]).sort((m, n) => Math.abs(n[2][0] - n[1][0]) - Math.abs(m[2][0] - m[1][0])).slice(0, +ROWS).forEach(([k, m, n]) => console.log(`  ${String(n[0] - m[0]).padStart(8)}  ${m[0]} -> ${n[0]}  draws ${m[1]} -> ${n[1]}  ${k.slice(0, 90)}`)); } console.log('page errors', a.errors, b.errors); })().catch(e => { console.error(String(e.stack || e).slice(0, 600)); process.exit(1); });
