// Home from Los Angeles by train: is home whole when the black lifts? Every thing in the scene that is shown is noted in the
// first picture after the black, and again 1, 3, 8 and 25 s later; what was not there at first sight is listed, with when it came.
//   node scripts/la-home-sight.cjs <siteDir> <outDir> [high]      (the walks are skipped; HOUR=the hour of the pictures, 12.5)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 6000, width: 960, height: 540 });
  const r = await page.evaluate(async ([HOUR, MODE]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test'); await wait(5000);
    for (let i = 0; i < 480 && !laTripTeleport(); i++) await wait(250);
    if (!laTrip.inLA) return { no: 'not in LA' };
    await wait(12000);
    laLifeStop = async () => true;
    tripWalk = async pts => { const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); };
    const name = o => { const l = []; for (let q = o; q && q !== scene; q = q.parent) if (q.name || q.userData.kind) l.unshift(q.name || q.userData.kind); return l.slice(0, 3).join(' > ') || (o.parent === scene ? '' : 'part of ' + o.parent.children.length + ' ') + (o.geometry ? o.geometry.type : o.type) + ' ' + (o.material && o.material.color ? o.material.color.getHexString() : '') + ' ' + ['x', 'y', 'z'].map(k => Math.round(o.getWorldPosition(new THREE.Vector3())[k])).join(','); };
    const look = () => { const s = new Map(); const walk = (o, on) => { on = on && o.visible; if (on && (o.isMesh || o.isPoints || o.isSprite || o.isLine) && !(o.isInstancedMesh && !o.count)) s.set(o, (o.isInstancedMesh ? o.count : 1) + (o.geometry && o.geometry.drawRange.count === 0 ? -1 : 0)); for (const c of o.children) walk(c, on); }; for (const c of scene.children) if (!/^(chunkProxies|pictureBatches|shadowBatches|twins|steadyLightStandIns)$/.test(c.name)) walk(c, true); return s; };
    const shot = () => { const was = window.__nodraw; window.__nodraw = false; if (HOUR >= 0) { applySkyForHour(HOUR, 200); for (let i = 0; i < 30; i++) updateRealism(clock.elapsedTime, 0); } renderWorld(); const u = renderer.domElement.toDataURL('image/jpeg', 0.85); window.__nodraw = was; return u; };
    const out = { came: {}, shots: {}, phases: [] }; let first = null, t0 = 0, cam = null;
    const fade = laFade; laFade = function (on, ...a) { const r = fade.call(this, on, ...a); if (!on && laTrip.phase === 'tunnel-back') { t0 = performance.now(); requestAnimationFrame(() => { first = look(); cam = camera.matrixWorld.clone(); out.shots.first = shot(); out.met = [[0.7, -0.4], [0.7, 0.1], [0.5, -0.8], [0.35, 0.3], [0, -0.3]].map(([x, y]) => { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x, y), camera); const h = ray.intersectObjects(scene.children, true).find(q => q.object.isMesh && q.object.visible); if (!h) return 'nothing'; const g = h.object.geometry.attributes, N = i => new THREE.Vector3().fromBufferAttribute(g.normal, i); return [name(h.object), h.object.material.type, 'at', h.point.toArray().map(Math.round), 'face', h.face.normal.toArray().map(v => v.toFixed(2)), 'corners', [h.face.a, h.face.b, h.face.c].map(i => N(i).toArray().map(v => v.toFixed(2)).join('/')).join(' ')].join(' '); }); }); } return r; };
    if (MODE) { state.cameraMode = MODE; }
    const trip = laTripReturn();
    for (let i = 0; i < 900 && !first; i++) await wait(100);
    if (!first) return { no: 'no first sight, phase ' + laTrip.phase };
    out.shown = first.size;
    const all = new Set(first.keys());
    for (const at of [1000, 3000, 8000, 14000, 25000]) {
      await wait(Math.max(0, at - (performance.now() - t0)));
      const now = look(), by = {}; now.forEach((n, o) => { if (!all.has(o)) { all.add(o); const k = name(o); by[k] = (by[k] || 0) + 1; } else if (first.has(o) && n > first.get(o) * 1.2 + 4) { first.set(o, n); by[name(o) + ' (more copies: ' + n + ')'] = 1; } });
      out.came[at] = by; out.phases.push(laTrip.phase + ' ' + ['x', 'y', 'z'].map(k => Math.round(camera.position[k])).join('/') + ' him ' + [indoorTrip.pos || state.botPos].map(q => Math.round(q.x) + '/' + Math.round(q.z)) + ' mode ' + state.cameraMode + ' cam ' + laTrip.cam + ' active ' + indoorTrip.active + ' room ' + Boolean(laTrip.room) + ' shot ' + Boolean(laTrip.shot) + ' kuber ' + Boolean(laTrip.kuber) + ' camCur ' + (laTrip.camCur ? Math.round(laTrip.camCur.p.x) : 'none') + ' target ' + Math.round(controls.target.x) + ' looks ' + (typeof followView !== 'undefined' ? '' : '') + ' cars ' + Math.round(laTrip.train.cars[0].group.getWorldPosition(new THREE.Vector3()).x)); out.shots[at] = shot();
    }
    let gone = 0; const now = look(); first.forEach((n, o) => { if (!now.has(o)) gone++; }); out.gone = gone;
    return out;
  }, [Number(process.env.HOUR || 12.5), process.env.CAMERA || '']);
  if (r.no) { console.log('FAILED', r.no, errors.slice(0, 2)); process.exit(1); }
  for (const k in r.shots) fs.writeFileSync(path.join(OUT, k + '.jpg'), Buffer.from(r.shots[k].split(',')[1], 'base64'));
  console.log('things shown at first sight', r.shown, 'phases', r.phases.join());
  for (const at in r.came) console.log(`came by ${at / 1000} s:`, Object.entries(r.came[at]).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => k + ' ' + n).join('; ') || 'nothing');
  console.log('met in the first picture:\n ' + (r.met || []).join('\n '));
  console.log('page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
