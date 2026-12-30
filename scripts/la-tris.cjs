// Triangles LA sends to the graphics card, by thing, in the picture and in its shadows, from the eyes of scripts/perf-same.cjs (street, beach).
//   node scripts/la-tris.cjs <siteDir> [high|balanced|fast] [top=14]      (counted, not drawn; about half a minute)
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high', TOP = '14'] = process.argv.slice(2);
require('./perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1500 });
  const r = await page.evaluate(async top => {
    const wait = ms => new Promise(q => setTimeout(q, ms));
    decideNextAction = async () => {}; await ensureLaLoaded(); laLife = () => {}; laSetUnlocked(true, 'test');
    if (typeof laKitsReady === 'function') await laKitsReady(); if (typeof laStationModels === 'function') await laStationModels();
    renderWorld = (f => function () { return window.__hold ? undefined : f.apply(this, arguments); })(window.__rw = renderWorld); window.__hold = true;
    laSceneEnter(); laShowLayers(true); await wait(9000);
    const name = o => { const l = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name && q.name !== 'la-world') l.unshift(q.name); return l.slice(0, 2).join('>') || o.type + ':' + ((o.material && (o.material.name || o.material.userData.finish)) || '') + (o.isInstancedMesh ? ' x' + o.count : ''); };
    let D = null, pass = 'picture'; const direct = renderer.renderBufferDirect, sm = renderer.shadowMap, sr = sm.render;
    renderer.renderBufferDirect = function (cam, sc, geo, mat, o, group) { const was = renderer.info.render.triangles; try { return direct.apply(this, arguments); } finally { if (D && o) { const n = renderer.info.render.triangles - was, k = name(o), e = D[k] || (D[k] = { picture: 0, shadow: 0 }); e[pass] += n; D['=all'][pass] += n; } } };
    sm.render = function () { const was = pass; pass = 'shadow'; try { return sr.apply(this, arguments); } finally { pass = was; } };
    const out = {}, eyes = { street: [[0, 14, 3], [-60, 12, 2]], beach: [[-250, 40, 4], [-200, 0, 3]] };
    for (const k in eyes) {
      const p = q => new THREE.Vector3(LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]), e = p(eyes[k][0]), t = p(eyes[k][1]);
      exploreCameraUpdate = () => { camera.position.copy(e); controls.target.copy(t); camera.lookAt(t); camera.updateMatrixWorld(); return true; };
      await wait(1500); for (let i = 0; i < 4; i++) { sm.needsUpdate = true; D = { '=all': { picture: 0, shadow: 0 } }; window.__rw(); await wait(60); }
      out[k] = Object.entries(D).sort((a, b) => b[1].picture + b[1].shadow - a[1].picture - a[1].shadow).slice(0, top).map(([n, v]) => `${n}: ${Math.round(v.picture / 1000)}k + shadow ${Math.round(v.shadow / 1000)}k`); D = null;
    }
    return out;
  }, +TOP);
  for (const k in r) console.log(`${path.basename(SITE)} ${LEVEL} ${k}\n  ` + r[k].join('\n  ')); if (errors.length) console.log('errors', errors.slice(0, 3));
  await browser.close(); process.exit(0);
})();
