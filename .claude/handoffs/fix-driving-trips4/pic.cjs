// pic.cjs <site> <out prefix>: the weighbridge with the low-loader on it, and the rig on the bank north of it
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./perf-lib.cjs'), L = require('./all-jobs-list.cjs');
(async () => { const srv = await serve(path.resolve(process.argv[2])), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 600 } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5, null, { timeout: 200000 });
  const out = await p.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; state.isPracticing = true;
    const Q = quarryState(); Object.assign(Q, { stage: 5, face: 4, benches: 3, shifts: 12 }); const n = 'A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'; state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n);
    quarryRefresh(); siteRefreshValley(quarryGroundBox ? quarryGroundBox() : { minX: -320, maxX: -140, minZ: -340, maxZ: -130 }); await wait(9000);
    const cam = new THREE.PerspectiveCamera(45, 1.6, 0.1, 900), pics = [], info = [];
    for (const [z, eye, at] of [[-172, [-140, 9, -160], [-170, 1, -166]], [-172, [-196, 14, -140], [-170, 1, -170]], [-136, [-146, 6, -140], [-170, 2, -128]]]) {
      Object.assign(v, { x: -170, z, rotY: Math.PI / 2, trailerYaw: 0 }); vehicleMeshes[v.id].userData.llAxle = null; vehicleMeshes[v.id].userData.llLastK = null; delete vehicleMeshes[v.id].userData.llRise; renderVehicles3D(); await wait(2500);
      cam.position.set(...eye); cam.lookAt(...at); cam.updateMatrixWorld(true); const s = renderer.getSize(new THREE.Vector2()); renderer.setSize(960, 600, false); renderer.render(scene, cam); pics.push(renderer.domElement.toDataURL('image/jpeg', 0.85)); renderer.setSize(s.x, s.y, false);
      const m = vehicleMeshes[v.id]; info.push([m.position.y.toFixed(2), (m.rotation.z || 0).toFixed(3), (m.userData.llPitch || 0).toFixed(3)].join()); }
    return { pics, info }; });
  out.pics.forEach((q, i) => fs.writeFileSync(process.argv[3] + i + '.jpg', Buffer.from(q.split(',')[1], 'base64'))); console.log(out.info.join(' | '), 'errors', errs.length, errs[0] || ''); await b.close(); srv.close(); process.exit(0); })().catch(e => { console.log(String(e).slice(0, 500)); process.exit(1); });
