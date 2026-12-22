// His lowest point against the drawn floor, standing still: outdoors, at home, and on every floor of the north building (BUG-229). node soles.cjs <site>
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(process.argv[2]); const { browser, page, errors } = await boot(srv, { nodraw: true, width: 320, height: 200, level: 'low', settle: 500, init: () => document.addEventListener('DOMContentLoaded', () => { window.decideNextAction = async () => {}; window.doWhenFree = () => false; window.keloDiscoverNearTick = () => {}; window.currentSeason = () => 'Summer'; window.pickUpMail = window.choreBringHome = async () => false; }, true) });
  page.on('console', m => { if (m.text().startsWith('@@')) console.log(m.text().slice(2)); }); page.setDefaultTimeout(0);
  await page.evaluate(async F => {
    currentSeason = () => 'Summer'; const wait = ms => new Promise(r => setTimeout(r, ms)), NB = NORTH_BUILDING, W = new THREE.Vector3();
    for (let i = 0; i < 80 && !keloIsFree(); i++) await wait(100);
    const kelo = new Set(); keloGroup.traverse(o => kelo.add(o));
    const look = name => { keloGroup.updateMatrixWorld(true); const out = [];
      for (const f of [keloLeftFoot, keloRightFoot]) {
        let low = 1e9; f.traverse(o => { if (!o.isMesh || !keloIkShown(o)) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { W.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (W.y < low) low = W.y; } });
        f.getWorldPosition(W); const ray = new THREE.Raycaster(new THREE.Vector3(W.x, W.y + 0.3, W.z), new THREE.Vector3(0, -1, 0), 0, 2), list = []; scene.traverseVisible(o => { if (o.isMesh && !kelo.has(o) && !o.isSkinnedMesh) list.push(o); });
        const h = ray.intersectObjects(list, false)[0]; const cm = v => (v / 1.6 * 100).toFixed(1);
        out.push(`mesh ${cm(low - (h ? h.point.y : NaN))} cm, ankle ${cm(W.y - KELO_IK.ankle - (h ? h.point.y : NaN))} cm`); }
      console.log(`@@${name}: over the drawn floor, left ${out[0]} | right ${out[1]} | root ${keloGroup.position.y.toFixed(3)}`); };
    const put = async (n, x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; state.isBusy = true; await wait(1800); look(n); };
    if (!F.includes(3) && !F.includes(4)) { await put('by his door, outdoors', HOUSE.x, HOUSE.z + 7); await put('at home', HOUSE.x, HOUSE.z + 1); await put('north building, an ordinary walk', NB.x + NB.aisles[0].x, NB.z + 6); await put('north hangar', NORTH_HANGAR.x, NORTH_HANGAR.z + 8); }
    state.vehicles = []; state.botPos = { x: NB.x + NB.doors.south.x, z: NB.z + NB.d / 2 + 3 }; state.targetPos = { ...state.botPos }; await wait(500); state.isBusy = false;
    await Promise.race([runNorthBuildingVisit({ stops: F.map(f => ({ floor: f, stand: { x: NB.aisles[0].x, z: 6 }, act: async () => { await wait(1500); look('north floor ' + f); return true; } })) }), wait(90000)]);
  }, (process.env.FLOORS || '1,2').split(',').map(Number));
  console.log('page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(String(e).slice(0, 300)); process.exit(1); });
