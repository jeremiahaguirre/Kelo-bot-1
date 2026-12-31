// node monitor.cjs <_site> <level: fast|balanced|high> <out.png>: a shoot on the stage; each drawing of the film hall's monitors: [new shaders, ms, shaders in all];
// then the lens before a monitor and its picture (BUG-752). Real drawing.
const path = require('path'), fs = require('fs'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => { const [site, level, png] = process.argv.slice(2), srv = await serve(path.resolve(site)), p = await boot(srv, { level, nodraw: true, seed: 7, settle: 800, width: 640, height: 360 });
  const r = await p.page.evaluate(async () => {
    const wait = ms => new Promise(q => setTimeout(q, ms)), until = async (f, s) => { for (let k = 0; k < s * 20 && !f(); k++) await wait(50); };
    decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let k = 0; k < 400 && !laTripTeleport(); k++) await wait(200); await until(() => laWorld && laTrip.phase === 'la', 60);
    const n = laWorld.places.stage2.node || laWorld.places.stage2.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z }); await until(() => laWorld.crowd.ready, 20); await wait(2500);
    laPrepareTake = async () => true; const st = laWorld.studio.stage, out = [], rr = renderer.render;
    renderer.render = function (s, c) { const mine = st.hall && c === st.hall.view.cam; if (!mine) return rr.apply(this, arguments); const was = new Set(renderer.info.programs), t = performance.now(), q = rr.apply(this, arguments); out.push([renderer.info.programs.filter(o => !was.has(o)).length, +(performance.now() - t).toFixed(1), renderer.info.programs.length]); return q; };
    laShoot(laWorld, LA_ROLES.find(q => q.id === 'cereal')); await until(() => out.length > 7, 100); renderer.render = rr;
    window.__nodraw = false; let pic = null; if (st.hall) { const V = st.hall.view; V.at = -1e9; laHallViewDraw(laWorld, st, performance.now()); const q = st.hall.g.children.filter(o => o.isMesh && o.geometry.type === 'PlaneGeometry')[0]; q.updateMatrixWorld(true);
      const at = q.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).transformDirection(q.matrixWorld), c = camera.clone(); c.position.copy(at).addScaledVector(n, 1); c.up.set(0, 1, 0); c.lookAt(at); c.layers.enable(LA_LAYER); c.near = 0.05; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      if (typeof postComposer !== 'undefined' && postComposer) { const P = postComposer.passes[0], own = P.camera; P.camera = c; postComposer.render(); P.camera = own; } else { renderer.setRenderTarget(null); renderer.render(scene, c); } pic = renderer.domElement.toDataURL('image/png'); }
    return { out, comp: Boolean(typeof postComposer !== 'undefined' && postComposer), pic }; });
  if (r.pic && png) fs.writeFileSync(png, Buffer.from(r.pic.split(',')[1], 'base64')); console.log(site, level, 'post chain', r.comp, '[new shaders, ms, in all]', JSON.stringify(r.out), 'page errors', p.errors.length, p.errors[0] || ''); await p.browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.log('ERR', String(e.stack || e).slice(0, 600)); process.exit(1); });
