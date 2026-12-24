// S=<scratch with farm.json> [LEVEL=fast|balanced|high] node barn-stages.cjs <_site> <out.jpg>   The barn going up: frame, walls and roof at half and whole, then done and with the camera inside; page errors
const fs = require('fs'), path = require('path'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), level = process.env.LEVEL || 'balanced';
  const { browser, page, errors } = await boot(srv, { level, width: 560, height: 350, settle: 1000, init: `(() => { const s = ${JSON.stringify(save)}; for (const k in s) if (k !== 'kelo-graphics') localStorage.setItem(k, s[k]); })()` });
  const out = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; const iv = () => { state.isBusy = true; requestAnimationFrame(iv); }; iv(); const rw = renderWorld; renderWorld = () => {};
    { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }
    const b = farmState().buildings.barn, r = farmBuildingRect('barn'), U = FARM_U, y = getAnalyticalGroundHeight(r.x, r.z); let V; const cv = document.createElement('canvas'); cv.width = 1680; cv.height = 1050; const g2 = cv.getContext('2d'), info = [];
    controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; }; V = [[r.x + 24 * U, y + 12 * U, r.z + 30 * U], [r.x, y + 3 * U, r.z]]; farmGlbLoad('barn'); await wait(4000);
    const list = [['frame', 0.5], ['frame', 1], ['walls', 0.5], ['walls', 1], ['roof', 0.5], ['roof', 1], ['done', 1], ['done', 1, true]];
    for (const [i, [stage, prog, inside]] of list.entries()) {
      Object.assign(b, { stage, prog }); if (inside) V = [[r.x + U, y + 1.9 * U, r.z + 13.4 * U], [r.x - U, y + 1.9 * U, r.z]]; farmRenderBuildings(); await wait(inside ? 4500 : 900); farmRenderBuildings(); await wait(300); exploreCameraUpdate(); camera.updateMatrixWorld(); rw(); rw();
      g2.drawImage(renderer.domElement, i % 3 * 560, Math.floor(i / 3) * 350, 560, 350); const m = farmBuildingMeshes.barn; let n = 0, all = 0; m.traverse(o => { if (o.isMesh) { all++; let v = true; for (let q = o; q && q !== m.parent; q = q.parent) v = v && q.visible; if (v) n++; } }); info.push([stage, prog, n + '/' + all, Boolean(farmIn.group && farmIn.group.visible)].join(' ')); g2.fillStyle = '#fff'; g2.font = '20px sans-serif'; g2.fillText(stage + ' ' + prog, i % 3 * 560 + 10, Math.floor(i / 3) * 350 + 24);
    }
    return { img: cv.toDataURL('image/jpeg', 0.88), info, level: graphicsLevel, wallet: state.wallet && state.wallet.balance, vehicles: state.vehicles.length };
  });
  fs.writeFileSync(process.argv[3], Buffer.from(out.img.split(',')[1], 'base64')); delete out.img; console.log(JSON.stringify(out), 'page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
